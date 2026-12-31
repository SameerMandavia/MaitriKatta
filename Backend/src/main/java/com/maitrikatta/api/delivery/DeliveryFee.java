package com.maitrikatta.api.delivery;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class DeliveryFee {

    private DeliveryFee() {
    }

    /**
     * Free up to and including the free radius. Beyond it, every started kilometre is charged:
     * with 1 km free, 1.01 to 2.00 km costs one kilometre and 2.01 km costs two.
     */
    public static long calculate(BigDecimal distanceKm, BigDecimal freeRadiusKm, long feePerKmPaise) {
        if (distanceKm.compareTo(freeRadiusKm) <= 0) {
            return 0;
        }
        long startedKm = distanceKm.subtract(freeRadiusKm).setScale(0, RoundingMode.CEILING).longValueExact();
        return Math.multiplyExact(startedKm, feePerKmPaise);
    }
}
