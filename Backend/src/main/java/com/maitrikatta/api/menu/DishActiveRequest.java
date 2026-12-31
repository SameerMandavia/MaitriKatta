package com.maitrikatta.api.menu;

import jakarta.validation.constraints.NotNull;

public record DishActiveRequest(@NotNull(message = "Say whether the dish is active.") Boolean active) {
}
