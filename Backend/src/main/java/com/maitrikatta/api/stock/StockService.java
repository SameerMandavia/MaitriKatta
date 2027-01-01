package com.maitrikatta.api.stock;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.menu.AdminDishResponse;
import com.maitrikatta.api.menu.Dish;
import com.maitrikatta.api.menu.DishRepository;
import com.maitrikatta.api.menu.MenuMapper;
import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.stock.StockChangeRequest.Type;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** The only place that changes stock, so every change leaves a movement behind. */
@Service
public class StockService {

    private static final int MAX_STOCK = 1_000_000;
    private static final Set<String> SORT_FIELDS = Set.of("id", "createdAt", "quantityChange");

    private final DishRepository dishes;
    private final StockMovementRepository movements;
    private final UserRepository users;
    private final MenuMapper menuMapper;
    private final AuditService audit;

    StockService(DishRepository dishes, StockMovementRepository movements, UserRepository users,
                 MenuMapper menuMapper, AuditService audit) {
        this.dishes = dishes;
        this.movements = movements;
        this.users = users;
        this.menuMapper = menuMapper;
        this.audit = audit;
    }

    @Transactional
    public AdminDishResponse change(Long dishId, StockChangeRequest request, AuthUser admin) {
        String note = request.note() == null ? "" : TextSanitizer.singleLine(request.note());
        if (request.type() == Type.RESTOCK && request.change() <= 0) {
            throw ApiException.validation(Map.of("change", "Enter how many portions were added."));
        }
        if (request.type() == Type.ADJUSTMENT && request.change() == 0) {
            throw ApiException.validation(Map.of("change", "Enter a quantity other than zero."));
        }
        if (request.type() == Type.ADJUSTMENT && note.isEmpty()) {
            throw ApiException.validation(Map.of("note", "Say why the stock is being adjusted."));
        }

        Dish dish = dishes.findForUpdate(dishId)
                .orElseThrow(() -> ApiException.notFound("This dish does not exist."));
        int before = dish.getStockQuantity();
        int after = before + request.change();
        if (after < 0) {
            throw ApiException.validation(Map.of("change", "Only " + before + " in stock."));
        }
        if (after > MAX_STOCK) {
            throw ApiException.validation(Map.of("change", "Stock cannot go above " + MAX_STOCK + "."));
        }

        StockReason reason = request.type() == Type.RESTOCK ? StockReason.RESTOCK : StockReason.ADJUSTMENT;
        apply(dish, request.change(), reason, users.getReferenceById(admin.id()), note.isEmpty() ? null : note,
                null);
        audit.record(AuditAction.STOCK_CHANGED, "Dish", dishId, dish.getName() + ": " + before,
                dish.getName() + ": " + after + " (" + reason + (note.isEmpty() ? "" : ", " + note) + ")");
        return menuMapper.toAdminResponse(dish);
    }

    /** For a dish created in the same transaction. The dish's own audit entry covers who did it. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void recordOpeningStock(Dish dish, int quantity) {
        apply(dish, quantity, StockReason.INITIAL, null, "Opening stock", null);
    }

    /** The dish must be locked and its stock already checked by the calling transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void takeForOrder(Dish dish, int quantity, Long orderId) {
        apply(dish, -quantity, StockReason.ORDER_PLACED, null, null, orderId);
    }

    /** For a cancelled order. The dish must be locked by the calling transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void returnFromOrder(Dish dish, int quantity, Long orderId) {
        apply(dish, quantity, StockReason.ORDER_CANCELLED, null, null, orderId);
    }

    /** For a dish that staff add to an order. The dish must be locked and its stock already checked. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void takeForChangedOrder(Dish dish, int quantity, Long orderId) {
        apply(dish, -quantity, StockReason.ORDER_CHANGED, null, null, orderId);
    }

    /** For a dish that staff take off an order. The dish must be locked by the calling transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void returnFromChangedOrder(Dish dish, int quantity, Long orderId) {
        apply(dish, quantity, StockReason.ORDER_CHANGED, null, null, orderId);
    }

    @Transactional(readOnly = true)
    public PageResponse<StockMovementResponse> search(Long dishId, StockReason reason, Pageable pageable) {
        return PageResponse.of(movements.search(dishId, reason, SafeSort.restrict(pageable, SORT_FIELDS)),
                StockMovementMapper::toResponse);
    }

    private void apply(Dish dish, int change, StockReason reason, User changedBy, String note,
                       Long orderId) {
        dish.setStockQuantity(dish.getStockQuantity() + change);
        movements.save(new StockMovement(dish, change, reason, changedBy, note, orderId));
    }
}
