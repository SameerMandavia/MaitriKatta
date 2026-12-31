package com.maitrikatta.api.delivery;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.maitrikatta.api.config.AppProperties;
import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

/**
 * Looks addresses up in OpenStreetMap. The public server's usage policy requires results to be cached,
 * at most one request per second, and a User-Agent that identifies the application:
 * https://operations.osmfoundation.org/policies/nominatim/
 */
@Component
@ConditionalOnProperty(name = "app.geocoding.provider", havingValue = "nominatim")
class NominatimGeocoder implements Geocoder {

    private static final Logger log = LoggerFactory.getLogger(NominatimGeocoder.class);

    private static final Duration MAX_QUEUE_TIME = Duration.ofSeconds(4);
    /** Nominatim ranks: 16 city, 19 suburb or village, 26 street, 30 building. */
    private static final int MIN_AREA_RANK = 19;
    private static final int MIN_STREET_RANK = 26;

    private final RestClient client;
    private final Duration minInterval;
    private final ReentrantLock turn = new ReentrantLock(true);
    private long nextRequestAt = System.nanoTime();

    // Repeated checks of one address (quote, then order) must agree and must not cost another request.
    private final Cache<String, Optional<Location>> cache = Caffeine.newBuilder()
            .maximumSize(10_000)
            .expireAfterWrite(Duration.ofHours(24))
            .build();

    @Autowired
    NominatimGeocoder(AppProperties properties) {
        this(clientWithTimeouts(), properties.geocoding(), Duration.ofMillis(1100));
    }

    NominatimGeocoder(RestClient.Builder builder, AppProperties.Geocoding config, Duration minInterval) {
        this.client = builder.baseUrl(config.nominatimUrl())
                .defaultHeader(HttpHeaders.USER_AGENT, config.userAgent())
                .build();
        this.minInterval = minInterval;
    }

    private static RestClient.Builder clientWithTimeouts() {
        var factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(5));
        return RestClient.builder().requestFactory(factory);
    }

    @Override
    public Optional<Location> locate(DeliveryAddress address, GeoPoint near) {
        // Flat and building names are often missing from the map, so fall back to the street, then the landmark.
        // The value says whether a match can only be approximate.
        String cityAndPincode = ", " + address.city() + ", " + address.pincode();
        Map<String, Boolean> queries = new LinkedHashMap<>();
        queries.put(address.line1() + ", " + address.line2() + cityAndPincode, false);
        queries.putIfAbsent(address.line2() + cityAndPincode, false);
        if (address.hasLandmark()) {
            queries.putIfAbsent(address.landmark() + cityAndPincode, true);
        }
        for (var query : queries.entrySet()) {
            Optional<Location> found = search(query.getKey(), near);
            if (found.isPresent()) {
                return found.map(l -> new Location(l.point(), l.approximate() || query.getValue()));
            }
        }
        return Optional.empty();
    }

    private Optional<Location> search(String query, GeoPoint near) {
        String key = query.toLowerCase(Locale.ROOT);
        Optional<Location> cached = cache.getIfPresent(key);
        if (cached != null) {
            return cached;
        }
        Optional<Location> result = parse(request(query, near));
        cache.put(key, result);
        return result;
    }

    private JsonNode request(String query, GeoPoint near) {
        waitForTurn();
        try {
            BigDecimal halfDegree = new BigDecimal("0.5");
            String box = near.longitude().subtract(halfDegree) + "," + near.latitude().add(halfDegree) + ","
                    + near.longitude().add(halfDegree) + "," + near.latitude().subtract(halfDegree);
            return client.get()
                    .uri(uri -> uri.path("/search")
                            .queryParam("format", "jsonv2").queryParam("countrycodes", "in").queryParam("limit", 1)
                            .queryParam("viewbox", "{box}").queryParam("q", "{q}").build(box, query))
                    .retrieve().body(JsonNode.class);
        } catch (RestClientException e) {
            // The message contains the URL, and with it the customer's address, so only the type is logged.
            log.warn("Address lookup failed: {}", e.getClass().getSimpleName());
            throw Geocoder.unavailable();
        } finally {
            nextRequestAt = System.nanoTime() + minInterval.toNanos();
            turn.unlock();
        }
    }

    /** Returns holding {@link #turn}, so there is never more than one request at a time. */
    private void waitForTurn() {
        try {
            if (!turn.tryLock(MAX_QUEUE_TIME.toMillis(), TimeUnit.MILLISECONDS)) {
                log.warn("Address lookups are queueing for too long");
                throw Geocoder.unavailable();
            }
            try {
                TimeUnit.NANOSECONDS.sleep(nextRequestAt - System.nanoTime());
            } catch (InterruptedException e) {
                turn.unlock();
                throw e;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw Geocoder.unavailable();
        }
    }

    private static Optional<Location> parse(JsonNode results) {
        if (results == null || !results.isArray() || results.isEmpty()) {
            return Optional.empty();
        }
        JsonNode place = results.get(0);
        int rank = place.path("place_rank").asInt(0);
        // A pincode or city covers many kilometres: too coarse to work out a delivery fee
        if (rank < MIN_AREA_RANK || place.path("addresstype").asString("").equals("postcode")) {
            return Optional.empty();
        }
        GeoPoint point = new GeoPoint(new BigDecimal(place.path("lat").asString()),
                new BigDecimal(place.path("lon").asString()));
        return Optional.of(new Location(point, rank < MIN_STREET_RANK));
    }
}
