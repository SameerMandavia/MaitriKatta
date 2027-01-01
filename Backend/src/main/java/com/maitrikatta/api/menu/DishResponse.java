package com.maitrikatta.api.menu;

/** A dish as customers see it. Only the last few portions are counted, in {@code left}; otherwise that is null. */
public record DishResponse(Long id, String name, String description, long pricePaise, boolean veg, String imageUrl,
                           boolean popular, boolean inStock, Integer left, CategorySummary category) {

    public record CategorySummary(Long id, String name, String slug) {
    }
}
