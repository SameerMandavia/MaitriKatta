package com.maitrikatta.api.settings;

import java.time.Instant;

/**
 * {@code nextOpening} is null while open, or when no opening is planned. {@code pausedUntil} is null unless an admin
 * has paused new orders. While {@code websiteClosed}, customers only see that the restaurant will be back.
 */
public record RestaurantStatusResponse(boolean open, Instant nextOpening, boolean scheduledOrdersEnabled,
                                       Instant pausedUntil, boolean websiteClosed) {

    static RestaurantStatusResponse of(OrderingSettings ordering, Instant now) {
        boolean open = ordering.isOpen(now);
        return new RestaurantStatusResponse(open, open ? null : ordering.nextOpening(now).orElse(null),
                ordering.scheduledOrdersEnabled(), ordering.isPaused(now) ? ordering.pausedUntil() : null,
                ordering.websiteClosed());
    }
}
