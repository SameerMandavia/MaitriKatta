package com.maitrikatta.api.orders;

import java.time.Instant;
import java.util.List;

/** An order with what only admins may see. {@code version} goes back with a change to the order. */
public record AdminOrderResponse(OrderResponse order, long version, Long customerId, boolean takenByPhone, Instant cashCollectedAt,
                                 List<HistoryEntry> history, List<Note> notes) {

    /** {@code by} is the name of whoever made the change. */
    public record HistoryEntry(OrderStatus status, Instant at, String by) {
    }

    public record Note(Long id, String text, Instant at, String by) {
    }
}
