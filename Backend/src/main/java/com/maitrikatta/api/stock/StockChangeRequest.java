package com.maitrikatta.api.stock;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** {@code change} is relative: 20 adds twenty portions, -3 removes three. */
public record StockChangeRequest(
        @NotNull(message = "Choose restock or adjustment.") Type type,
        @NotNull(message = "Enter a quantity.") @Min(value = -100_000, message = "This quantity is too large.")
        @Max(value = 100_000, message = "This quantity is too large.") Integer change,
        @Size(max = 300, message = "Use at most 300 characters.") String note) {

    public enum Type {
        /** New stock arrived. The change must be positive. */
        RESTOCK,
        /** A correction, such as wastage or a recount. A note is required. */
        ADJUSTMENT
    }
}
