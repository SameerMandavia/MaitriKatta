package com.maitrikatta.api.orders;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

public record CartItem(
        @NotNull(message = "Choose a dish.") Long dishId,
        @NotNull(message = "Choose a quantity.") @Min(value = 1, message = "Choose at least 1.")
        @Max(value = 1000, message = "This quantity is too large.") Integer quantity) {

    /** Dish id to quantity, sorted by id, with repeated dishes added together. */
    static Map<Long, Integer> quantities(List<CartItem> items) {
        Map<Long, Integer> quantities = new TreeMap<>();
        items.forEach(item -> quantities.merge(item.dishId(), item.quantity(), Integer::sum));
        return quantities;
    }
}
