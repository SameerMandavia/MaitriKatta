package com.maitrikatta.api.orders;

import java.util.Locale;
import java.util.Optional;

public enum OrderStatus {
    PLACED, PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED;

    /** Empty when the order is finished. */
    Optional<OrderStatus> next() {
        return switch (this) {
            case PLACED -> Optional.of(PREPARING);
            case PREPARING -> Optional.of(OUT_FOR_DELIVERY);
            case OUT_FOR_DELIVERY -> Optional.of(DELIVERED);
            case DELIVERED, CANCELLED -> Optional.empty();
        };
    }

    /** For messages, such as "out for delivery". */
    String label() {
        return name().toLowerCase(Locale.ROOT).replace('_', ' ');
    }
}
