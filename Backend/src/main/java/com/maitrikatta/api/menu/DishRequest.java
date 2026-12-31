package com.maitrikatta.api.menu;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * {@code initialStock} is only accepted when creating a dish. Later changes go through the stock
 * endpoint, so that they are logged.
 */
public record DishRequest(
        @NotNull(message = "Choose a category.") Long categoryId,
        @NotBlank(message = "Enter a name.") @Size(max = 120, message = "Use at most 120 characters.") String name,
        @NotNull(message = "Enter a description.")
        @Size(max = 500, message = "Use at most 500 characters.") String description,
        @NotNull(message = "Enter a price.") @Min(value = 1, message = "The price must be more than zero.")
        @Max(value = 10_000_000, message = "The price is too high.") Long pricePaise,
        @NotNull(message = "Choose veg or non-veg.") Boolean veg,
        @NotNull(message = "Enter a low-stock threshold.") @Min(value = 0, message = "Use 0 or more.")
        @Max(value = 100_000, message = "Use 100,000 or less.") Integer lowStockThreshold,
        @NotNull(message = "Say whether this is a popular dish.") Boolean popular,
        @NotNull(message = "Say whether the dish is active.") Boolean active,
        @Min(value = 0, message = "Use 0 or more.")
        @Max(value = 100_000, message = "Use 100,000 or less.") Integer initialStock) {
}
