package com.maitrikatta.api.menu;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank(message = "Enter a name.") @Size(max = 80, message = "Use at most 80 characters.") String name,
        @NotNull(message = "Enter a position.") @Min(value = 0, message = "Use 0 or more.")
        @Max(value = 10_000, message = "Use 10,000 or less.") Integer displayOrder,
        @NotNull(message = "Say whether the category is active.") Boolean active) {
}
