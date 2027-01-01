package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.security.AuthUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/phone-orders")
@Tag(name = "Admin: phone orders")
public class PhoneOrderController {

    private final PhoneOrderService phoneOrders;
    private final OrderService orders;

    public PhoneOrderController(PhoneOrderService phoneOrders, OrderService orders) {
        this.phoneOrders = phoneOrders;
        this.orders = orders;
    }

    /** A POST, so that the number does not end up in an address or a log. */
    @PostMapping("/caller")
    CallerResponse caller(@Valid @RequestBody PhoneOrderRequests.Caller body) {
        return phoneOrders.findCaller(body.phone());
    }

    /** Lists every problem a customer would have. Staff may go past some of them, see {@link OrderService}. */
    @PostMapping("/quote")
    QuoteResponse quote(@Valid @RequestBody QuoteRequest body) {
        return orders.quote(body);
    }

    /** With an Idempotency-Key, as when customers order. */
    @PostMapping
    ResponseEntity<OrderResponse> place(
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody PhoneOrderRequests.NewOrder body, @AuthenticationPrincipal AuthUser admin) {
        if (idempotencyKey == null || !idempotencyKey.matches("[A-Za-z0-9-]{16,64}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IDEMPOTENCY_KEY_REQUIRED",
                    "Send an Idempotency-Key header of 16 to 64 letters, digits or hyphens.");
        }
        OrderService.Placement placement = orders.placeByPhone(admin.id(), idempotencyKey, body.asPlaced());
        return ResponseEntity.status(placement.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .body(placement.order());
    }
}
