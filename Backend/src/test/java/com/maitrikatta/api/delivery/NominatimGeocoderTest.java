package com.maitrikatta.api.delivery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.client.ExpectedCount.once;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.config.AppProperties;
import java.math.BigDecimal;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class NominatimGeocoderTest {

    private static final GeoPoint RESTAURANT = new GeoPoint(new BigDecimal("28.63"), new BigDecimal("77.21"));
    private static final DeliveryAddress ADDRESS =
            new DeliveryAddress("Flat 1, Rose & Co", "Janpath", "India Gate", "New Delhi", "110001");

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final NominatimGeocoder geocoder = new NominatimGeocoder(builder,
            new AppProperties.Geocoding("nominatim", "https://maps.test", "test-agent/1.0"), Duration.ZERO);

    @Test
    void fallsBackFromFlatToStreetAndCachesTheAnswer() {
        // "&" must be encoded, or the rest of the address would be lost
        expect("Rose%20%26%20Co", "[]");
        expect("q=Janpath", place(26, "secondary"));

        for (int i = 0; i < 2; i++) {
            Geocoder.Location location = geocoder.locate(ADDRESS, RESTAURANT).orElseThrow();
            assertThat(location.point().latitude()).isEqualByComparingTo("28.628135");
            assertThat(location.approximate()).isFalse();
        }
        server.verify();
    }

    @Test
    void ignoresPincodeAndCityMatchesAndMarksLandmarksApproximate() {
        expect("q=Flat", place(21, "postcode"));
        expect("q=Janpath", place(16, "city"));
        expect("q=India", place(30, "tourism"));
        assertThat(geocoder.locate(ADDRESS, RESTAURANT).orElseThrow().approximate()).isTrue();
    }

    @Test
    void anAreaMatchIsApproximate() {
        expect("q=Flat", place(19, "suburb"));
        assertThat(geocoder.locate(ADDRESS, RESTAURANT).orElseThrow().approximate()).isTrue();
    }

    @Test
    void anUnknownAddressIsEmpty() {
        expect("q=Flat", "[]");
        expect("q=Janpath", "[]");
        expect("q=India", "[]");
        assertThat(geocoder.locate(ADDRESS, RESTAURANT)).isEmpty();
    }

    @Test
    void failuresAreReportedWithoutTheAddressAndAreNotCached() {
        server.expect(once(), requestTo(containsString("q=Flat"))).andRespond(withServerError());
        expect("q=Flat", place(30, "building"));
        assertThatThrownBy(() -> geocoder.locate(ADDRESS, RESTAURANT))
                .isInstanceOf(ApiException.class).hasNoCause().hasMessageNotContaining("Janpath");
        assertThat(geocoder.locate(ADDRESS, RESTAURANT)).isPresent();
    }

    private void expect(String urlPart, String response) {
        server.expect(once(), requestTo(containsString(urlPart)))
                .andExpect(header("User-Agent", "test-agent/1.0"))
                .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));
    }

    private static String place(int rank, String type) {
        return """
                [{"lat":"28.6281353","lon":"77.2194742","place_rank":%d,"addresstype":"%s"}]""".formatted(rank, type);
    }
}
