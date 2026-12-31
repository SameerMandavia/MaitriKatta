package com.maitrikatta.api.policy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PolicyPageUpdateRequest(
        @NotBlank(message = "Enter a title.") @Size(max = 150, message = "Use at most 150 characters.") String title,
        @NotBlank(message = "Enter the page text.")
        @Size(max = 50_000, message = "Use at most 50,000 characters.") String content,
        @NotNull(message = "Say whether this page still needs review.") Boolean needsReview) {
}
