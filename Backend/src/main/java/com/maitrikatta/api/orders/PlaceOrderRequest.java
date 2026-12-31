package com.maitrikatta.api.orders;

import com.maitrikatta.api.delivery.DeliveryAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/**
 * {@code expectedTotalPaise} is the total the customer saw and agreed to. The order is refused when the
 * server arrives at a different total.
 */
public record PlaceOrderRequest(
        @NotEmpty(message = "Your cart is empty.")
        @Size(max = 50, message = "Order at most 50 different dishes.") List<@Valid @NotNull CartItem> items,
        @NotBlank(message = "Enter your name.") @Size(max = 100, message = "Use at most 100 characters.") String name,
        @NotBlank(message = "Enter your mobile number.") String phone,
        @NotNull(message = "Enter a delivery address.") @Valid DeliveryAddress address,
        @Size(max = 500, message = "Use at most 500 characters.") String notes,
        @Size(max = 40, message = "This promo code is not valid.") String promoCode,
        Instant scheduledFor,
        @NotNull(message = "The total is missing.") Long expectedTotalPaise,
        @AssertTrue(message = "Please accept the terms and the cancellation policy.") boolean consent) {

    /** Keeps the customer's details out of logs. */
    @Override
    public String toString() {
        return "PlaceOrderRequest[redacted]";
    }
}
