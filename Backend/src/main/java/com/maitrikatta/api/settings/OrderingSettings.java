package com.maitrikatta.api.settings;

import com.maitrikatta.api.delivery.GeoPoint;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** The settings that decide whether an order is accepted and what it costs. */
public record OrderingSettings(
        /* Null until an admin has set the restaurant's coordinates. */
        GeoPoint restaurantLocation,
        OpeningSchedule schedule,
        /* Set when an admin has stopped new orders for a while. Null or in the past when not. */
        Instant pausedUntil,
        /* Until an admin opens it again, whatever the opening hours say. */
        boolean websiteClosed,
        boolean scheduledOrdersEnabled,
        BigDecimal freeDeliveryRadiusKm,
        long deliveryFeePerKmPaise,
        BigDecimal maxDeliveryRadiusKm,
        long minOrderValuePaise,
        int maxQuantityPerItem,
        int estimatedDeliveryMinutes,
        BigDecimal gstRatePercent) {

    private static final int SCHEDULING_DAYS = 3;

    public boolean isPaused(Instant now) {
        return pausedUntil != null && now.isBefore(pausedUntil);
    }

    /** Whether an order for right now is accepted. */
    public boolean isOpen(Instant now) {
        return !websiteClosed && schedule.isOpen(now) && !isPaused(now);
    }

    /** The next time orders are accepted again, while they are not. Empty when no opening is planned. */
    public Optional<Instant> nextOpening(Instant now) {
        if (websiteClosed) {
            return Optional.empty();
        }
        return isPaused(now) && schedule.isOpen(pausedUntil)
                ? Optional.of(pausedUntil)
                : schedule.nextOpening(afterPause(now));
    }

    private Instant afterPause(Instant now) {
        return isPaused(now) ? pausedUntil : now;
    }

    /** Empty when scheduled orders are switched off, or the website is closed. */
    public List<Instant> deliverySlots(Instant now) {
        return scheduledOrdersEnabled && !websiteClosed
                ? schedule.deliverySlots(afterPause(now), Duration.ofMinutes(estimatedDeliveryMinutes), SCHEDULING_DAYS)
                : List.of();
    }
}
