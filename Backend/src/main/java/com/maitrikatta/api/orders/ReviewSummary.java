package com.maitrikatta.api.orders;

/** {@code averageRating} is null when there are no reviews. {@code pending} ones wait for an admin. */
public record ReviewSummary(Double averageRating, long total, long pending) {
}
