package com.maitrikatta.api.delivery;

import com.maitrikatta.api.common.ApiException;
import java.util.Optional;
import org.springframework.http.HttpStatus;

/** Turns an address into coordinates. Implement this to switch to another map service. */
public interface Geocoder {

    /** {@code approximate} means the match was an area or landmark, not the street itself. */
    record Location(GeoPoint point, boolean approximate) {
    }

    /**
     * @param near the restaurant; used to prefer nearby matches
     * @return empty when the address cannot be found
     * @throws ApiException with code GEOCODER_UNAVAILABLE when the service does not answer
     */
    Optional<Location> locate(DeliveryAddress address, GeoPoint near);

    static ApiException unavailable() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "GEOCODER_UNAVAILABLE",
                "We could not check your address just now. Please try again in a moment.");
    }
}
