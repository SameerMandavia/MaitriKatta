package com.maitrikatta.api.menu;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** The popular dishes, the first one first. */
public record TopDishesRequest(
        @NotNull(message = "Choose the dishes.")
        @Size(max = 20, message = "Choose at most 20 dishes.") List<@NotNull Long> ids) {
}
