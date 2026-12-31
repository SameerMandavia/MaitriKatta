package com.maitrikatta.api.orders;

import com.maitrikatta.api.delivery.DeliveryAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/** Leave {@code address} out until the customer has entered one; the delivery fee is then unknown. */
public record QuoteRequest(
        @NotEmpty(message = "Your cart is empty.")
        @Size(max = 50, message = "Order at most 50 different dishes.") List<@Valid @NotNull CartItem> items,
        @Valid DeliveryAddress address,
        @Size(max = 40, message = "This promo code is not valid.") String promoCode,
        Instant scheduledFor) {
}
