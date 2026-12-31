package com.maitrikatta.api.orders;

import java.time.Instant;
import java.util.List;

/** An order with what only admins may see. */
public record AdminOrderResponse(OrderResponse order, Long customerId, Instant cashCollectedAt,
                                 List<HistoryEntry> history) {

    /** {@code by} is the name of whoever made the change. */
    public record HistoryEntry(OrderStatus status, Instant at, String by) {
    }
}
