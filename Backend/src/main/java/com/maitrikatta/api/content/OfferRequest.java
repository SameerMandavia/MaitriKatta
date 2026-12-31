package com.maitrikatta.api.content;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/** {@code discountText} (such as "20% off") or {@code pricePaise} is shown large. Set at most one of them. */
public record OfferRequest(
        @NotBlank(message = "Enter a title.") @Size(max = 120, message = "Use at most 120 characters.") String title,
        @NotNull(message = "Enter a description, or leave it empty.")
        @Size(max = 500, message = "Use at most 500 characters.") String description,
        @Size(max = 80, message = "Use at most 80 characters.") String discountText,
        @Min(value = 1, message = "Enter a price above zero.")
        @Max(value = 10_000_000, message = "This price is too high.") Long pricePaise,
        @NotNull(message = "Choose the first day.") Instant startsAt,
        @NotNull(message = "Choose the last day.") Instant endsAt,
        @NotNull(message = "Say whether the offer is switched on.") Boolean active) {
}
