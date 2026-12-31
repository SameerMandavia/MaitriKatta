package com.maitrikatta.api.orders;

import jakarta.validation.constraints.NotNull;
import java.time.Instant;

/** {@code updatedAt} is that of the review as the admin read it. Only approving needs it. */
public record ReviewStatusRequest(@NotNull(message = "Choose a status.") ReviewStatus status, Instant updatedAt) {
}
