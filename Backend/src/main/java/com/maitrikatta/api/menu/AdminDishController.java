package com.maitrikatta.api.menu;

import com.maitrikatta.api.common.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/dishes")
@Tag(name = "Admin: dishes")
public class AdminDishController {

    private final DishService dishes;

    public AdminDishController(DishService dishes) {
        this.dishes = dishes;
    }

    @GetMapping
    PageResponse<AdminDishResponse> list(
            @ParameterObject DishFilter filter,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) Boolean lowStock,
            @ParameterObject @PageableDefault(size = 20, sort = {"category.displayOrder", "id"}) Pageable pageable) {
        return dishes.searchAll(filter, active, lowStock, pageable);
    }

    @GetMapping("/{id}")
    AdminDishResponse get(@PathVariable Long id) {
        return dishes.get(id);
    }

    /** Replaces the popular dishes, in the order of the homepage. */
    @PutMapping("/popular")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void setTop(@Valid @RequestBody TopDishesRequest body) {
        dishes.setTop(body.ids());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminDishResponse create(@Valid @RequestBody DishRequest body) {
        return dishes.create(body);
    }

    @PutMapping("/{id}")
    AdminDishResponse update(@PathVariable Long id, @Valid @RequestBody DishRequest body) {
        return dishes.update(id, body);
    }

    @PatchMapping("/{id}/active")
    AdminDishResponse setActive(@PathVariable Long id, @Valid @RequestBody DishActiveRequest body) {
        return dishes.setActive(id, body.active());
    }

    @PostMapping(path = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    AdminDishResponse setImage(@PathVariable Long id, @RequestPart MultipartFile file) {
        return dishes.setImage(id, file);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        dishes.delete(id);
    }
}
