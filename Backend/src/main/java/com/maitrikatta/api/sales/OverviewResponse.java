package com.maitrikatta.api.sales;

/**
 * What waits for an admin right now, and how today is going. {@code uncollectedOrders} were delivered, on any day,
 * without anybody marking the cash as collected.
 */
public record OverviewResponse(long newOrders, long openOrders, long openMessages, long newReviews,
                               long lowStockDishes, long problems, long uncollectedOrders, long uncollectedPaise,
                               long deliveredToday, long salesTodayPaise) {
}
