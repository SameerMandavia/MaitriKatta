package com.maitrikatta.api.orders;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * What the order would cost now, and everything that stops it from being placed.
 * {@code distanceKm} and {@code deliveryFeePaise} are null, and the total excludes delivery, until the
 * address is known.
 */
public record QuoteResponse(
        List<Line> items,
        long subtotalPaise,
        String promoCode,
        long discountPaise,
        BigDecimal distanceKm,
        Boolean distanceApproximate,
        Long deliveryFeePaise,
        BigDecimal gstRatePercent,
        long gstPaise,
        long totalPaise,
        long minOrderValuePaise,
        long amountToMinimumPaise,
        int estimatedDeliveryMinutes,
        Instant nextOpening,
        List<Problem> problems) {

    public record Line(Long dishId, String name, boolean veg, long unitPricePaise, int quantity, long lineTotalPaise) {
    }

    /** {@code dishId} is set when the problem is about one dish. */
    public record Problem(ProblemCode code, String message, Long dishId) {
    }

    public enum ProblemCode {
        ORDERING_NOT_SET_UP, CLOSED, PAUSED, SLOT_UNAVAILABLE, DISH_UNAVAILABLE, INSUFFICIENT_STOCK,
        QUANTITY_LIMIT, BELOW_MINIMUM, PROMO_INVALID, ADDRESS_NOT_FOUND, OUT_OF_RANGE
    }
}
