package com.maitrikatta.api.stock;

import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.menu.AdminDishResponse;
import com.maitrikatta.api.security.AuthUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin: stock")
public class AdminStockController {

    private final StockService stock;

    public AdminStockController(StockService stock) {
        this.stock = stock;
    }

    @PostMapping("/dishes/{id}/stock")
    AdminDishResponse change(@PathVariable Long id, @Valid @RequestBody StockChangeRequest body,
                             @AuthenticationPrincipal AuthUser admin) {
        return stock.change(id, body, admin);
    }

    @GetMapping("/stock-movements")
    PageResponse<StockMovementResponse> movements(
            @RequestParam(required = false) Long dishId,
            @RequestParam(required = false) StockReason reason,
            @ParameterObject @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return stock.search(dishId, reason, pageable);
    }
}
