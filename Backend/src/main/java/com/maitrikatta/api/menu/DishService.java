package com.maitrikatta.api.menu;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.media.ImageStorage;
import com.maitrikatta.api.stock.StockService;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DishService {

    private static final Set<String> PUBLIC_SORT_FIELDS = Set.of("id", "name", "pricePaise", "category.displayOrder");
    private static final Set<String> ADMIN_SORT_FIELDS = Set.of("id", "name", "pricePaise", "category.displayOrder",
            "stockQuantity", "createdAt", "updatedAt", "popularPosition");
    private static final Sort MENU_ORDER = Sort.by("category.displayOrder", "id");

    private final DishRepository dishes;
    private final CategoryRepository categories;
    private final StockService stock;
    private final ImageStorage images;
    private final MenuMapper mapper;
    private final Bestsellers bestsellers;
    private final AuditService audit;

    DishService(DishRepository dishes, CategoryRepository categories, StockService stock, ImageStorage images,
                MenuMapper mapper, Bestsellers bestsellers, AuditService audit) {
        this.dishes = dishes;
        this.categories = categories;
        this.stock = stock;
        this.images = images;
        this.mapper = mapper;
        this.bestsellers = bestsellers;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<DishResponse> searchMenu(DishFilter filter, Pageable pageable) {
        Pageable safe = pageable.getSort().isSorted() ? SafeSort.restrict(pageable, PUBLIC_SORT_FIELDS)
                : PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                        Boolean.TRUE.equals(filter.popular()) ? Sort.by("popularPosition").and(MENU_ORDER) : MENU_ORDER);
        return PageResponse.of(dishes.findAll(filter.toSpecification().and(DishFilter.onPublicMenu()), safe),
                this::toPublicResponse);
    }

    @Transactional(readOnly = true)
    public DishResponse getFromMenu(Long id) {
        return dishes.findOne(DishFilter.onPublicMenu().and((root, query, cb) -> cb.equal(root.get("id"), id)))
                .map(this::toPublicResponse).orElseThrow(DishService::notFound);
    }

    private DishResponse toPublicResponse(Dish dish) {
        return mapper.toPublicResponse(dish, bestsellers.dishIds().contains(dish.getId()));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminDishResponse> searchAll(DishFilter filter, Boolean active, Boolean lowStock,
                                                     Pageable pageable) {
        Specification<Dish> conditions = filter.toSpecification();
        if (active != null) {
            conditions = conditions.and(DishFilter.isActive(active));
        }
        if (lowStock != null) {
            conditions = conditions.and(DishFilter.isLowStock(lowStock));
        }
        return PageResponse.of(dishes.findAll(conditions, SafeSort.restrict(pageable, ADMIN_SORT_FIELDS)),
                mapper::toAdminResponse);
    }

    @Transactional(readOnly = true)
    public AdminDishResponse get(Long id) {
        return dishes.findById(id).filter(dish -> !dish.isDeleted()).map(mapper::toAdminResponse)
                .orElseThrow(DishService::notFound);
    }

    @Transactional
    public AdminDishResponse create(DishRequest request) {
        Dish dish = dishes.save(new Dish(findCategory(request.categoryId()), request, name(request),
                description(request)));
        audit.record(AuditAction.DISH_CREATED, "Dish", dish.getId(), null,
                describe(dish) + "\nPrice: " + Money.format(dish.getPricePaise()));
        if (request.initialStock() != null && request.initialStock() > 0) {
            stock.recordOpeningStock(dish, request.initialStock());
        }
        return mapper.toAdminResponse(dish);
    }

    @Transactional
    public AdminDishResponse update(Long id, DishRequest request) {
        if (request.initialStock() != null) {
            throw ApiException.validation(Map.of("initialStock", "Change stock with a restock or adjustment."));
        }
        Dish dish = findForUpdate(id);
        String before = describe(dish);
        long oldPrice = dish.getPricePaise();
        dish.update(findCategory(request.categoryId()), request, name(request), description(request));
        auditUpdate(dish, before);
        if (oldPrice != dish.getPricePaise()) {
            audit.record(AuditAction.DISH_PRICE_CHANGED, "Dish", id,
                    dish.getName() + ": " + Money.format(oldPrice), dish.getName() + ": " + Money.format(dish.getPricePaise()));
        }
        return mapper.toAdminResponse(dish);
    }

    @Transactional
    public AdminDishResponse setActive(Long id, boolean active) {
        Dish dish = findForUpdate(id);
        String before = describe(dish);
        dish.setActive(active);
        auditUpdate(dish, before);
        return mapper.toAdminResponse(dish);
    }

    /** Exactly these dishes are popular afterwards, in this order. */
    @Transactional
    public void setTop(List<Long> ids) {
        // Sorted by id, so that two admins at the same moment lock them in the same order
        TreeSet<Long> all = new TreeSet<>(ids);
        all.addAll(dishes.findPopularIds());
        List<Dish> locked = all.stream().map(this::findForUpdate).toList();
        String old = names(topDishes());
        locked.forEach(dish -> {
            int position = ids.indexOf(dish.getId());
            dish.setPopular(position < 0 ? null : position);
        });
        String now = names(topDishes());
        if (!old.equals(now)) {
            audit.record(AuditAction.TOP_DISHES_CHANGED, "Dish", "top", old, now);
        }
    }

    private List<Dish> topDishes() {
        return dishes.findByPopularTrueAndDeletedAtIsNullOrderByPopularPositionAscCategoryDisplayOrderAscIdAsc();
    }

    private static String names(List<Dish> list) {
        return list.stream().map(Dish::getName).collect(Collectors.joining(", "));
    }

    @Transactional
    public AdminDishResponse setImage(Long id, MultipartFile file) {
        Dish dish = findForUpdate(id);
        String before = describe(dish);
        dish.setImageUrl(images.replace(dish.getImageUrl(), file));
        auditUpdate(dish, before);
        return mapper.toAdminResponse(dish);
    }

    /** Hides the dish for good. The row stays, because past orders and stock movements refer to it. */
    @Transactional
    public void delete(Long id) {
        Dish dish = findForUpdate(id);
        audit.record(AuditAction.DISH_DELETED, "Dish", id, describe(dish), null);
        images.deleteOnCommit(dish.getImageUrl());
        dish.delete();
    }

    private void auditUpdate(Dish dish, String before) {
        String after = describe(dish);
        if (!before.equals(after)) {
            audit.record(AuditAction.DISH_UPDATED, "Dish", dish.getId(), before, after);
        }
    }

    private Dish findForUpdate(Long id) {
        return dishes.findForUpdate(id).orElseThrow(DishService::notFound);
    }

    private Category findCategory(Long id) {
        return categories.findById(id).orElseThrow(() -> ApiException.validation(
                Map.of("categoryId", "This category does not exist.")));
    }

    private static String name(DishRequest request) {
        return TextSanitizer.singleLine(request.name());
    }

    private static String description(DishRequest request) {
        return TextSanitizer.multiLine(request.description());
    }

    private static ApiException notFound() {
        return ApiException.notFound("This dish does not exist.");
    }

    /** Everything except price and stock, which have audit entries of their own. */
    private static String describe(Dish dish) {
        return """
                Name: %s
                Category: %s
                Description: %s
                Type: %s
                Low-stock threshold: %d
                Popular: %s
                Active: %s
                Image: %s""".formatted(dish.getName(), dish.getCategory().getName(), dish.getDescription(),
                dish.isVeg() ? "veg" : "non-veg", dish.getLowStockThreshold(), dish.isPopular(), dish.isActive(),
                dish.getImageUrl() == null ? "none" : dish.getImageUrl());
    }
}
