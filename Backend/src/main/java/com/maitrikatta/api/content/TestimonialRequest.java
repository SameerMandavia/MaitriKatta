package com.maitrikatta.api.content;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TestimonialRequest(
        @NotBlank(message = "Enter who said it.")
        @Size(max = 100, message = "Use at most 100 characters.") String authorName,
        @NotBlank(message = "Enter what they said.")
        @Size(max = 1000, message = "Use at most 1000 characters.") String content,
        @Min(value = 1, message = "Use 1 to 5 stars.") @Max(value = 5, message = "Use 1 to 5 stars.") Integer rating,
        @NotNull(message = "Say whether visitors see it.") Boolean visible) {
}
