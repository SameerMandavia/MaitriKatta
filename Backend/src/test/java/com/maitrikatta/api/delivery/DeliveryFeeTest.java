package com.maitrikatta.api.delivery;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class DeliveryFeeTest {

    @ParameterizedTest
    @CsvSource({"0,0", "0.99,0", "1.00,0", "1.01,1000", "2.00,1000", "2.01,2000", "4.70,4000"})
    void chargesEachStartedKilometreBeyondTheFreeRadius(BigDecimal distance, long fee) {
        assertThat(DeliveryFee.calculate(distance, new BigDecimal("1.00"), 1000)).isEqualTo(fee);
    }

    @Test
    void respectsAFractionalFreeRadius() {
        assertThat(DeliveryFee.calculate(new BigDecimal("2.50"), new BigDecimal("1.50"), 1500)).isEqualTo(1500);
        assertThat(DeliveryFee.calculate(new BigDecimal("2.51"), new BigDecimal("1.50"), 1500)).isEqualTo(3000);
    }

    @Test
    void measuresKnownDistances() {
        GeoPoint mumbai = point("19.0760", "72.8777");
        GeoPoint delhi = point("28.7041", "77.1025");
        assertThat(mumbai.distanceKmTo(delhi).doubleValue()).isBetween(1145.0, 1160.0);
        assertThat(mumbai.distanceKmTo(mumbai)).isEqualByComparingTo("0");
        assertThat(mumbai.distanceKmTo(delhi)).isEqualTo(delhi.distanceKmTo(mumbai));
    }

    private static GeoPoint point(String latitude, String longitude) {
        return new GeoPoint(new BigDecimal(latitude), new BigDecimal(longitude));
    }
}
