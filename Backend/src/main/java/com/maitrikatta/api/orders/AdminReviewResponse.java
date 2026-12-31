package com.maitrikatta.api.orders;

import java.time.Instant;

/** {@code updatedAt} says which version of the words this is. Send it back when approving. */
public record AdminReviewResponse(Long id, String orderNumber, String customerName, int rating, String comment,
                                  ReviewStatus status, Instant updatedAt) {
}
