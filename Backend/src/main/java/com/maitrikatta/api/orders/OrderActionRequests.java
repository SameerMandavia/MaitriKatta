package com.maitrikatta.api.orders;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** What an admin can send to change an order. */
final class OrderActionRequests {

    private OrderActionRequests() {
    }

    /** {@code cashCollected} is optional, and may only be true when the order is delivered. */
    record StatusChange(@NotNull(message = "Choose a status.") OrderStatus status, Boolean cashCollected) {
        boolean withCash() {
            return Boolean.TRUE.equals(cashCollected);
        }
    }

    /** False takes back a payment that was marked by mistake. */
    record CashCollection(@NotNull(message = "Say whether the cash was collected.") Boolean collected) {
    }

    /** The customer sees the reason. {@code returnToStock} is false when the food has already been cooked. */
    record Cancellation(
            @NotBlank(message = "Say why the order is cancelled.")
            @Size(max = 500, message = "Use at most 500 characters.") String reason,
            @NotNull(message = "Say whether the dishes go back into stock.") Boolean returnToStock) {
    }
}
