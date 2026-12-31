package com.maitrikatta.api.sales;

import java.time.LocalDate;
import java.util.List;

/**
 * Delivered orders, counted on the day in India on which they were delivered. {@code totals.salesPaise} is what the
 * customers pay: dishes, less discounts, plus delivery and GST. {@code days} has every day of the period.
 */
public record SalesResponse(LocalDate from, LocalDate to, Totals totals, long cancelledOrders, List<Day> days,
                            List<TopDish> topDishes) {

    /** {@code cashDuePaise} is the part of the sales that nobody has marked as collected. */
    public record Totals(long orders, long salesPaise, long dishesPaise, long discountPaise, long deliveryFeePaise,
                         long gstPaise, long cashDuePaise) {
    }

    public record Day(LocalDate day, long orders, long salesPaise) {
    }

    /** {@code salesPaise} is before discounts, which belong to a whole order. */
    public record TopDish(Long dishId, String name, long quantity, long salesPaise) {
    }
}
