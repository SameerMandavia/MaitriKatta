package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.security.AuthUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/orders")
@Tag(name = "Admin: orders")
public class AdminOrderController {

    private final AdminOrderService orders;

    public AdminOrderController(AdminOrderService orders) {
        this.orders = orders;
    }

    @GetMapping
    PageResponse<OrderResponse> list(@ParameterObject OrderFilter filter,
            @ParameterObject @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return orders.search(filter, pageable);
    }

    @GetMapping("/{orderNumber}")
    AdminOrderResponse get(@PathVariable String orderNumber) {
        return orders.get(orderNumber);
    }

    /** Moves an order one step on: PLACED, PREPARING, OUT_FOR_DELIVERY, DELIVERED. */
    @PatchMapping("/{orderNumber}/status")
    AdminOrderResponse changeStatus(@PathVariable String orderNumber,
            @Valid @RequestBody OrderActionRequests.StatusChange body, @AuthenticationPrincipal AuthUser admin) {
        return orders.changeStatus(orderNumber, body, admin.id());
    }

    @PutMapping("/{orderNumber}/cash")
    AdminOrderResponse setCashCollected(@PathVariable String orderNumber,
            @Valid @RequestBody OrderActionRequests.CashCollection body, @AuthenticationPrincipal AuthUser admin) {
        return orders.setCashCollected(orderNumber, body.collected(), admin.id());
    }

    /** At any stage before delivery. No fee is charged. */
    @PostMapping("/{orderNumber}/cancel")
    AdminOrderResponse cancel(@PathVariable String orderNumber,
            @Valid @RequestBody OrderActionRequests.Cancellation body, @AuthenticationPrincipal AuthUser admin) {
        return orders.cancel(orderNumber, body, admin.id());
    }
}
