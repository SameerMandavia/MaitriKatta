package com.maitrikatta.api.orders;

import com.maitrikatta.api.audit.AuditAction;
import com.maitrikatta.api.audit.AuditService;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.Money;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.common.SafeSort;
import com.maitrikatta.api.common.TextSanitizer;
import com.maitrikatta.api.payment.PaymentStatus;
import com.maitrikatta.api.user.User;
import com.maitrikatta.api.user.UserRepository;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Every change locks the order first, so two admins (or a double tap) cannot change it at the same time. */
@Service
public class AdminOrderService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "placedAt", "totalPaise");

    private final OrderRepository orders;
    private final UserRepository users;
    private final OrderCancellation cancellation;
    private final AuditService audit;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    AdminOrderService(OrderRepository orders, UserRepository users, OrderCancellation cancellation,
                      AuditService audit, ApplicationEventPublisher events, Clock clock) {
        this.orders = orders;
        this.users = users;
        this.cancellation = cancellation;
        this.audit = audit;
        this.events = events;
        this.clock = clock;
    }

    /** Phone numbers are masked, except for riders. Otherwise only the page of one order shows the number. */
    @Transactional(readOnly = true)
    PageResponse<OrderResponse> search(OrderFilter filter, OrderAccess access, Pageable pageable) {
        return PageResponse.of(orders.findAll(access.restrict(filter).toSpecification().and(access.visible(clock.instant())),
                        SafeSort.restrict(pageable, SORT_FIELDS)),
                order -> access.hide(access.needsPhone() ? OrderMapper.toResponse(order) : OrderMapper.toListResponse(order)));
    }

    /** Orders that somebody may not see do not exist for them. */
    @Transactional(readOnly = true)
    void requireVisible(String orderNumber, OrderAccess access) {
        if (access != OrderAccess.EVERYTHING && !orders.exists(access.visible(clock.instant())
                .and((root, query, cb) -> cb.equal(root.get("orderNumber"), orderNumber)))) {
            throw notFound();
        }
    }

    @Transactional(readOnly = true)
    public AdminOrderResponse get(String orderNumber) {
        return toResponse(orders.findByOrderNumber(orderNumber).orElseThrow(AdminOrderService::notFound));
    }

    /** Asking for the status that the order already has changes nothing, so repeating a request is safe. */
    @Transactional
    public AdminOrderResponse changeStatus(String orderNumber, OrderActionRequests.StatusChange request,
                                           Long adminId) {
        CustomerOrder order = lock(orderNumber);
        OrderStatus from = order.getStatus();
        OrderStatus to = request.status();
        if (request.withCash() && to != OrderStatus.DELIVERED) {
            throw ApiException.validation(Map.of("cashCollected", "Cash is collected on delivery."));
        }
        if (from != to) {
            if (from.next().filter(to::equals).isEmpty()) {
                throw conflict("ORDER_STATUS_CHANGED", "This order is now " + from.label()
                        + ", so it cannot be changed to " + to.label() + ".");
            }
            order.moveTo(to, adminId, clock.instant());
            audit.record(AuditAction.ORDER_STATUS_CHANGED, "Order", orderNumber, from.name(), to.name());
            if (to == OrderStatus.OUT_FOR_DELIVERY) {
                tellCustomer(OrderUpdate.Kind.ON_ITS_WAY, order);
            }
        }
        if (request.withCash()) {
            collect(order, true, adminId);
        }
        return saved(order);
    }

    @Transactional
    public AdminOrderResponse setCashCollected(String orderNumber, boolean collected, Long adminId) {
        CustomerOrder order = lock(orderNumber);
        if (order.getStatus() != OrderStatus.OUT_FOR_DELIVERY && order.getStatus() != OrderStatus.DELIVERED) {
            throw conflict("CASH_NOT_DUE", "This order is " + order.getStatus().label() + ", so no cash is due.");
        }
        collect(order, collected, adminId);
        return saved(order);
    }

    @Transactional
    public AdminOrderResponse cancel(String orderNumber, OrderActionRequests.Cancellation request, Long adminId) {
        String reason = TextSanitizer.singleLine(request.reason());
        if (reason.isEmpty()) {
            throw ApiException.validation(Map.of("reason", "Say why the order is cancelled."));
        }
        CustomerOrder order = lock(orderNumber);
        OrderStatus from = order.getStatus();
        if (from.next().isEmpty()) {
            throw conflict("ORDER_STATUS_CHANGED", "This order is already " + from.label() + ".");
        }
        if (order.cashPayment().getStatus() == PaymentStatus.COLLECTED) {
            throw conflict("CASH_COLLECTED", "Cash was collected for this order. Mark it as not collected first.");
        }
        cancellation.cancel(order, reason, request.returnToStock(), adminId);
        audit.record(AuditAction.ORDER_CANCELLED, "Order", orderNumber, from.name(), reason
                + (request.returnToStock() ? " (dishes returned to stock)" : " (dishes not returned to stock)"));
        tellCustomer(OrderUpdate.Kind.CANCELLED, order);
        return saved(order);
    }

    private void tellCustomer(OrderUpdate.Kind kind, CustomerOrder order) {
        events.publishEvent(new OrderUpdate(kind, order.getOrderNumber(), order.getCustomerPhone()));
    }

    private void collect(CustomerOrder order, boolean collected, Long adminId) {
        if (order.cashPayment().setCollected(collected, adminId, clock.instant())) {
            audit.record(AuditAction.ORDER_CASH_CHANGED, "Order", order.getOrderNumber(), null,
                    Money.format(order.getTotalPaise()) + (collected ? " collected" : " marked as not collected"));
        }
    }

    CustomerOrder lock(String orderNumber) {
        return orders.findForUpdate(orderNumber).orElseThrow(AdminOrderService::notFound);
    }

    /** After a change. Writing it first gives the order its new version. */
    AdminOrderResponse saved(CustomerOrder order) {
        orders.flush();
        return toResponse(order);
    }

    private AdminOrderResponse toResponse(CustomerOrder order) {
        List<Long> ids = Stream.concat(order.getStatusHistory().stream().map(OrderStatusHistory::getChangedBy),
                        order.getStaffNotes().stream().map(OrderNote::getAuthorId))
                .filter(Objects::nonNull).distinct().toList();
        Map<Long, String> names = users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, User::getName));
        return new AdminOrderResponse(OrderMapper.toResponse(order), order.getVersion(), order.getUserId(),
                order.isTakenByPhone(),
                order.cashPayment().getCollectedAt(),
                order.getStatusHistory().stream().map(entry -> new AdminOrderResponse.HistoryEntry(
                        entry.getToStatus(), entry.getCreatedAt(), names.get(entry.getChangedBy()))).toList(),
                order.getStaffNotes().stream().map(note -> new AdminOrderResponse.Note(note.getId(), note.getBody(),
                        note.getCreatedAt(), names.get(note.getAuthorId()))).toList());
    }

    static ApiException notFound() {
        return ApiException.notFound("This order does not exist.");
    }

    private static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message);
    }
}
