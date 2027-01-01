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
    private final OrderEditService edits;

    public AdminOrderController(AdminOrderService orders, OrderEditService edits) {
        this.orders = orders;
        this.edits = edits;
    }

    @GetMapping
    PageResponse<OrderResponse> list(@ParameterObject OrderFilter filter, @AuthenticationPrincipal AuthUser user,
            @ParameterObject @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return orders.search(filter, OrderAccess.of(user.role()), pageable);
    }

    @GetMapping("/{orderNumber}")
    AdminOrderResponse get(@PathVariable String orderNumber, @AuthenticationPrincipal AuthUser user) {
        return check(orderNumber, user).hide(orders.get(orderNumber));
    }

    /** Moves an order one step on: PLACED, PREPARING, OUT_FOR_DELIVERY, DELIVERED. */
    @PatchMapping("/{orderNumber}/status")
    AdminOrderResponse changeStatus(@PathVariable String orderNumber,
            @Valid @RequestBody OrderActionRequests.StatusChange body, @AuthenticationPrincipal AuthUser admin) {
        OrderAccess access = check(orderNumber, admin);
        access.requireStep(body.status());
        return access.hide(orders.changeStatus(orderNumber, body, admin.id()));
    }

    @PutMapping("/{orderNumber}/cash")
    AdminOrderResponse setCashCollected(@PathVariable String orderNumber,
            @Valid @RequestBody OrderActionRequests.CashCollection body, @AuthenticationPrincipal AuthUser admin) {
        return check(orderNumber, admin).hide(orders.setCashCollected(orderNumber, body.collected(), admin.id()));
    }

    /** At any stage before delivery. No fee is charged. */
    @PostMapping("/{orderNumber}/cancel")
    AdminOrderResponse cancel(@PathVariable String orderNumber,
            @Valid @RequestBody OrderActionRequests.Cancellation body, @AuthenticationPrincipal AuthUser admin) {
        return orders.cancel(orderNumber, body, admin.id());
    }

    /** Takes back the last step, which was tapped by mistake. */
    @PostMapping("/{orderNumber}/undo")
    AdminOrderResponse undo(@PathVariable String orderNumber, @Valid @RequestBody OrderEditRequests.Undo body,
            @AuthenticationPrincipal AuthUser admin) {
        OrderAccess access = check(orderNumber, admin);
        access.requireStep(body.status());
        return access.hide(edits.undo(orderNumber, body));
    }

    /** What the order would cost with these dishes. Changes nothing. */
    @PostMapping("/{orderNumber}/dishes/preview")
    OrderPrices previewDishes(@PathVariable String orderNumber,
            @Valid @RequestBody OrderEditRequests.DishesPreview body) {
        return edits.previewDishes(orderNumber, body);
    }

    /** Until the order is sent out. */
    @PutMapping("/{orderNumber}/dishes")
    AdminOrderResponse changeDishes(@PathVariable String orderNumber,
            @Valid @RequestBody OrderEditRequests.Dishes body) {
        return edits.changeDishes(orderNumber, body);
    }

    /** What the order would cost when it is delivered there. Changes nothing. */
    @PostMapping("/{orderNumber}/delivery/preview")
    OrderPrices previewPlace(@PathVariable String orderNumber,
            @Valid @RequestBody OrderEditRequests.PlacePreview body) {
        return edits.previewPlace(orderNumber, body);
    }

    /** Until the order is delivered. */
    @PutMapping("/{orderNumber}/delivery")
    AdminOrderResponse changeDelivery(@PathVariable String orderNumber,
            @Valid @RequestBody OrderEditRequests.Delivery body) {
        return edits.changeDelivery(orderNumber, body);
    }

    /** Until the cash is collected. */
    @PutMapping("/{orderNumber}/money-off")
    AdminOrderResponse giveMoneyOff(@PathVariable String orderNumber,
            @Valid @RequestBody OrderEditRequests.MoneyOff body) {
        return edits.giveMoneyOff(orderNumber, body);
    }

    @PostMapping("/{orderNumber}/notes")
    AdminOrderResponse addNote(@PathVariable String orderNumber, @Valid @RequestBody OrderEditRequests.Note body,
            @AuthenticationPrincipal AuthUser admin) {
        return check(orderNumber, admin).hide(edits.addNote(orderNumber, body, admin.id()));
    }

    private OrderAccess check(String orderNumber, AuthUser user) {
        OrderAccess access = OrderAccess.of(user.role());
        orders.requireVisible(orderNumber, access);
        return access;
    }
}
