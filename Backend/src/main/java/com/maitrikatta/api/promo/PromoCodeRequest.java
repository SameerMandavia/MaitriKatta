package com.maitrikatta.api.promo;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.Instant;

/** Set {@code percentOff} for PERCENT codes and {@code flatOffPaise} for FLAT codes, never both. */
public record PromoCodeRequest(
        @NotNull(message = "Enter a code.")
        @Pattern(regexp = "\\s*[A-Za-z0-9_-]{3,40}\\s*",
                message = "Use 3 to 40 letters, digits, hyphens or underscores.") String code,
        @NotNull(message = "Choose a percentage or a flat amount.") DiscountType discountType,
        @DecimalMin(value = "0.01", message = "Enter more than 0%.")
        @DecimalMax(value = "100", message = "Enter at most 100%.")
        @Digits(integer = 3, fraction = 2, message = "Use at most 2 decimal places.") BigDecimal percentOff,
        @Min(value = 1, message = "Enter an amount above zero.")
        @Max(value = 10_000_000, message = "This amount is too high.") Long flatOffPaise,
        @NotNull(message = "Enter a minimum order value, or 0.") @Min(value = 0, message = "Use 0 or more.")
        @Max(value = 10_000_000, message = "This amount is too high.") Long minOrderPaise,
        @Min(value = 1, message = "Use 1 or more, or leave it empty for no limit.") Integer usageLimit,
        Instant expiresAt,
        @NotNull(message = "Say whether the code is active.") Boolean active) {
}
