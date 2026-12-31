package com.maitrikatta.api.orders;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CartItem(
        @NotNull(message = "Choose a dish.") Long dishId,
        @NotNull(message = "Choose a quantity.") @Min(value = 1, message = "Choose at least 1.")
        @Max(value = 1000, message = "This quantity is too large.") Integer quantity) {
}
