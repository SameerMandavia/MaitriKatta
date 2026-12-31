package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.security.AuthUser;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Checkout and orders")
public class OrderController {

    private final OrderService orders;
    private final RateLimiter rateLimiter;

    public OrderController(OrderService orders, RateLimiter rateLimiter) {
        this.orders = orders;
        this.rateLimiter = rateLimiter;
    }

    /** Prices the cart and lists every problem, without placing an order. */
    @PostMapping("/checkout/quote")
    QuoteResponse quote(@Valid @RequestBody QuoteRequest body, @AuthenticationPrincipal AuthUser user) {
        rateLimiter.check(Limit.QUOTE_PER_USER, user.id().toString());
        if (body.promoCode() != null && !body.promoCode().isBlank()) {
            rateLimiter.check(Limit.PROMO_PER_USER, user.id().toString());
        }
        return orders.quote(body);
    }

    /**
     * Send a new random Idempotency-Key for each checkout, and the same key when retrying it.
     * Returns 201 for a new order and 200 when this key has already placed one.
     */
    @PostMapping("/orders")
    ResponseEntity<OrderResponse> place(
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody PlaceOrderRequest body, @AuthenticationPrincipal AuthUser user) {
        if (idempotencyKey == null || !idempotencyKey.matches("[A-Za-z0-9-]{16,64}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "IDEMPOTENCY_KEY_REQUIRED",
                    "Send an Idempotency-Key header of 16 to 64 letters, digits or hyphens.");
        }
        rateLimiter.check(Limit.ORDER_PER_USER, user.id().toString());
        OrderService.Placement placement = orders.place(user.id(), idempotencyKey, body);
        return ResponseEntity.status(placement.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .body(placement.order());
    }

    @GetMapping("/orders")
    PageResponse<OrderResponse> list(@AuthenticationPrincipal AuthUser user,
            @ParameterObject @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return orders.listOwn(user.id(), pageable);
    }

    @GetMapping("/orders/{orderNumber}")
    OrderResponse get(@PathVariable String orderNumber, @AuthenticationPrincipal AuthUser user) {
        return orders.getOwn(user.id(), orderNumber);
    }

    /** Free of charge, while the order is PLACED. Answers 409 once the kitchen has started. */
    @PostMapping("/orders/{orderNumber}/cancel")
    OrderResponse cancel(@PathVariable String orderNumber, @AuthenticationPrincipal AuthUser user) {
        return orders.cancel(user.id(), orderNumber);
    }

    /** Rates a delivered order. Sending it again changes the review. */
    @PutMapping("/orders/{orderNumber}/review")
    OrderResponse review(@PathVariable String orderNumber, @Valid @RequestBody ReviewRequest body,
            @AuthenticationPrincipal AuthUser user) {
        return orders.review(user.id(), orderNumber, body);
    }
}
