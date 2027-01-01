package com.maitrikatta.api.orders;

import com.maitrikatta.api.delivery.DeliveryAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What an admin can send to put an order right. {@code version} is the version of the order that the admin
 * saw: a change that is based on an older one is refused, so that nobody undoes the work of a colleague.
 */
final class OrderEditRequests {

    private static final String NO_VERSION = "Open the order again.";
    private static final String NO_DISHES =
            "Leave at least one dish. To take everything off, cancel the order instead.";

    private OrderEditRequests() {
    }

    /** All dishes that the order should have from now on. */
    record DishesPreview(
            @NotEmpty(message = NO_DISHES)
            @Size(max = 50, message = "Use at most 50 different dishes.") List<@Valid @NotNull CartItem> items) {
    }

    /** The customer sees the reason. {@code returnToStock} is about the portions that are taken off. */
    record Dishes(
            @NotEmpty(message = NO_DISHES)
            @Size(max = 50, message = "Use at most 50 different dishes.") List<@Valid @NotNull CartItem> items,
            @NotBlank(message = "Say why the dishes change.")
            @Size(max = 300, message = "Use at most 300 characters.") String reason,
            @NotNull(message = "Say whether the dishes go back into stock.") Boolean returnToStock,
            @NotNull(message = "The total is missing.") Long expectedTotalPaise,
            @NotNull(message = NO_VERSION) Long version) {
    }

    record PlacePreview(@NotNull(message = "Enter the address.") @Valid DeliveryAddress place) {
    }

    /**
     * Either {@code address}, which corrects the words but not the place, or {@code place}, which is
     * somewhere else and so has its own distance and delivery fee.
     */
    record Delivery(
            @NotBlank(message = "Enter the name.") @Size(max = 100, message = "Use at most 100 characters.") String name,
            @NotBlank(message = "Enter the mobile number.") String phone,
            @Size(max = 600, message = "Use at most 600 characters.") String address,
            @Valid DeliveryAddress place,
            Long expectedTotalPaise,
            @NotNull(message = NO_VERSION) Long version) {

        /** Keeps the customer's details out of logs. */
        @Override
        public String toString() {
            return "Delivery[redacted]";
        }
    }

    /** The whole amount, not something on top of an earlier one. Zero takes it back, and needs no reason. */
    record MoneyOff(
            @NotNull(message = "Enter an amount.") @Min(value = 0, message = "Enter an amount above zero.")
            @Max(value = 100_000_000, message = "This amount is too large.") Long amountPaise,
            @Size(max = 300, message = "Use at most 300 characters.") String reason,
            @NotNull(message = NO_VERSION) Long version) {
    }

    /** {@code status} is the step to undo. Sending it makes a double tap harmless. */
    record Undo(@NotNull(message = "Choose the step to undo.") OrderStatus status) {
    }

    record Note(
            @NotBlank(message = "Write something first.")
            @Size(max = 500, message = "Use at most 500 characters.") String text) {

        /** Staff may write about the customer. */
        @Override
        public String toString() {
            return "Note[redacted]";
        }
    }
}
