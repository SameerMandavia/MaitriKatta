package com.maitrikatta.api.menu;

import com.maitrikatta.api.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Menu")
public class MenuController {

    private final CategoryService categories;
    private final DishService dishes;

    public MenuController(CategoryService categories, DishService dishes) {
        this.categories = categories;
        this.dishes = dishes;
    }

    @GetMapping("/categories")
    PageResponse<CategoryResponse> categories(
            @ParameterObject @PageableDefault(size = 100, sort = "displayOrder") Pageable pageable) {
        return categories.listActive(pageable);
    }

    @GetMapping("/dishes")
    PageResponse<DishResponse> dishes(@ParameterObject DishFilter filter,
            @ParameterObject @PageableDefault(size = 100, sort = {"category.displayOrder", "id"}) Pageable pageable) {
        return dishes.searchMenu(filter, pageable);
    }

    @GetMapping("/dishes/{id}")
    DishResponse dish(@PathVariable Long id) {
        return dishes.getFromMenu(id);
    }
}
