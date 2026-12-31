package com.maitrikatta.api.delivery;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;
import java.util.regex.Pattern;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * For tests and offline development. An address whose first line contains "2.5 km" is 2.5 km from the
 * restaurant, "unknown" is not found, and anything else is 0.5 km away.
 */
@Component
@Profile("!prod")
@ConditionalOnProperty(name = "app.geocoding.provider", havingValue = "fake")
class FakeGeocoder implements Geocoder {

    private static final Pattern DISTANCE = Pattern.compile("(\\d+(?:\\.\\d+)?) km");
    private static final BigDecimal KM_PER_DEGREE = new BigDecimal("111.19508");

    @Override
    public Optional<Location> locate(DeliveryAddress address, GeoPoint near) {
        if (address.line1().contains("unknown")) {
            return Optional.empty();
        }
        var matcher = DISTANCE.matcher(address.line1());
        BigDecimal km = new BigDecimal(matcher.find() ? matcher.group(1) : "0.5");
        BigDecimal north = km.divide(KM_PER_DEGREE, 8, RoundingMode.HALF_UP);
        return Optional.of(new Location(new GeoPoint(near.latitude().add(north), near.longitude()), false));
    }
}
