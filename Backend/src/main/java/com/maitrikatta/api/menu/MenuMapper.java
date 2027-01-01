package com.maitrikatta.api.menu;

import com.maitrikatta.api.media.ImageStorage;
import com.maitrikatta.api.menu.DishResponse.CategorySummary;
import org.springframework.stereotype.Component;

@Component
public class MenuMapper {

    private final ImageStorage images;

    MenuMapper(ImageStorage images) {
        this.images = images;
    }

    static CategoryResponse toResponse(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getSlug(),
                category.getDisplayOrder(), category.isActive());
    }

    DishResponse toPublicResponse(Dish dish, boolean bestseller) {
        return new DishResponse(dish.getId(), dish.getName(), dish.getDescription(), dish.getPricePaise(),
                dish.isVeg(), images.publicUrl(dish.getImageUrl()), dish.isPopular(), bestseller,
                dish.getStockQuantity() > 0, dish.portionsLeft(), summary(dish.getCategory()));
    }

    public AdminDishResponse toAdminResponse(Dish dish) {
        return new AdminDishResponse(dish.getId(), dish.getName(), dish.getDescription(), dish.getPricePaise(),
                dish.isVeg(), images.publicUrl(dish.getImageUrl()), dish.isPopular(), dish.isActive(),
                dish.getStockQuantity(), dish.getLowStockThreshold(), dish.isLowStock(), summary(dish.getCategory()));
    }

    private static CategorySummary summary(Category category) {
        return new CategorySummary(category.getId(), category.getName(), category.getSlug());
    }
}
