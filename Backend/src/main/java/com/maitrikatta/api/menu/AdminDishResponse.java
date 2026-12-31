package com.maitrikatta.api.menu;

public record AdminDishResponse(Long id, String name, String description, long pricePaise, boolean veg,
                                String imageUrl, boolean popular, boolean active, int stockQuantity,
                                int lowStockThreshold, boolean lowStock, DishResponse.CategorySummary category) {
}
