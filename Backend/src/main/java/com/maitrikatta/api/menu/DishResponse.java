package com.maitrikatta.api.menu;

/** A dish as customers see it. The exact stock level is not revealed. */
public record DishResponse(Long id, String name, String description, long pricePaise, boolean veg, String imageUrl,
                           boolean popular, boolean inStock, CategorySummary category) {

    public record CategorySummary(Long id, String name, String slug) {
    }
}
