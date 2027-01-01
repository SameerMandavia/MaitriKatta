package com.maitrikatta.api.orders;

import com.maitrikatta.api.delivery.DeliveryAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/** What staff send while they take an order by phone. */
final class PhoneOrderRequests {

    private PhoneOrderRequests() {
    }

    record Caller(@NotBlank(message = "Enter the mobile number.") String phone) {

        /** Keeps the number out of logs. */
        @Override
        public String toString() {
            return "Caller[redacted]";
        }
    }

    record NewOrder(
            @NotEmpty(message = "Add a dish first.")
            @Size(max = 50, message = "Order at most 50 different dishes.") List<@Valid @NotNull CartItem> items,
            @NotBlank(message = "Enter the name.") @Size(max = 100, message = "Use at most 100 characters.") String name,
            @NotBlank(message = "Enter the mobile number.") String phone,
            @NotNull(message = "Enter a delivery address.") @Valid DeliveryAddress address,
            @Size(max = 500, message = "Use at most 500 characters.") String notes,
            Instant scheduledFor,
            @NotNull(message = "The total is missing.") Long expectedTotalPaise) {

        /** The same order as customers send it. Only they can use promo codes; staff give money off instead. */
        PlaceOrderRequest asPlaced() {
            return new PlaceOrderRequest(items, name, phone, address, notes, null, scheduledFor, expectedTotalPaise, true);
        }

        /** Keeps the customer's details out of logs. */
        @Override
        public String toString() {
            return "NewOrder[redacted]";
        }
    }
}
