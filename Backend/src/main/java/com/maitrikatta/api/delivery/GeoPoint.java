package com.maitrikatta.api.delivery;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record GeoPoint(BigDecimal latitude, BigDecimal longitude) {

    private static final double EARTH_RADIUS_KM = 6371.0088;

    public GeoPoint {
        latitude = latitude.setScale(6, RoundingMode.HALF_UP);
        longitude = longitude.setScale(6, RoundingMode.HALF_UP);
    }

    /** Straight-line (haversine) distance, rounded to 10 metres. */
    public BigDecimal distanceKmTo(GeoPoint other) {
        double lat1 = Math.toRadians(latitude.doubleValue());
        double lat2 = Math.toRadians(other.latitude.doubleValue());
        double halfLat = (lat2 - lat1) / 2;
        double halfLng = Math.toRadians(other.longitude.subtract(longitude).doubleValue()) / 2;
        double a = Math.pow(Math.sin(halfLat), 2)
                + Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin(halfLng), 2);
        return BigDecimal.valueOf(2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a))))
                .setScale(2, RoundingMode.HALF_UP);
    }
}
