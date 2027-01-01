package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.user.RoleName;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;

/**
 * What somebody sees of the orders, and which steps are theirs. The kitchen never sees phone numbers and addresses,
 * and riders only see orders that are on the road.
 */
enum OrderAccess {

    EVERYTHING(EnumSet.allOf(OrderStatus.class), null),
    KITCHEN(EnumSet.of(OrderStatus.PREPARING, OrderStatus.OUT_FOR_DELIVERY), "cancelledAt",
            OrderStatus.PLACED, OrderStatus.PREPARING, OrderStatus.OUT_FOR_DELIVERY),
    DELIVERY(EnumSet.of(OrderStatus.DELIVERED), "deliveredAt", OrderStatus.OUT_FOR_DELIVERY);

    /** How long an order stays in sight after it is finished, to correct a mistake or to see why it is gone. */
    private static final Duration AFTERWARDS = Duration.ofHours(12);

    private final Set<OrderStatus> steps;
    private final String finishedAt;
    private final Set<OrderStatus> open;

    OrderAccess(Set<OrderStatus> steps, String finishedAt, OrderStatus... open) {
        this.steps = steps;
        this.finishedAt = finishedAt;
        this.open = Set.of(open);
    }

    static OrderAccess of(RoleName role) {
        return switch (role) {
            case ADMIN, MANAGER -> EVERYTHING;
            case KITCHEN -> KITCHEN;
            case DELIVERY -> DELIVERY;
            case CUSTOMER -> throw new IllegalArgumentException("Customers have pages of their own");
        };
    }

    Specification<CustomerOrder> visible(Instant now) {
        return (root, query, cb) -> this == EVERYTHING ? cb.conjunction() : cb.or(root.get("status").in(open),
                cb.greaterThan(root.<Instant>get(finishedAt), now.minus(AFTERWARDS)));
    }

    /** Searching by phone number or customer would tell what is hidden, so only the status counts for the others. */
    OrderFilter restrict(OrderFilter filter) {
        return this == EVERYTHING ? filter : new OrderFilter(null, filter.status(), null, null, null, null);
    }

    /** For moving an order to {@code reached}, and for taking that step back. */
    void requireStep(OrderStatus reached) {
        if (!steps.contains(reached)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "This step is for somebody else to take.");
        }
    }

    boolean needsPhone() {
        return this == DELIVERY;
    }

    OrderResponse hide(OrderResponse order) {
        return this == KITCHEN ? order.withoutContact() : order;
    }

    AdminOrderResponse hide(AdminOrderResponse response) {
        return this == EVERYTHING ? response : new AdminOrderResponse(hide(response.order()), response.version(), null,
                response.takenByPhone(), response.cashCollectedAt(), response.history(), response.notes());
    }
}
