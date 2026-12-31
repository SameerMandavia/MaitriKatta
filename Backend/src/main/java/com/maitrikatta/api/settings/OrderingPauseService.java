package com.maitrikatta.api.settings;

import com.maitrikatta.api.common.ApiException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.node.JsonNodeFactory;

/** Stops new orders for a while. A pause ends by itself, and orders that were already placed carry on. */
@Service
public class OrderingPauseService {

    public enum Length {
        HALF_HOUR, TODAY
    }

    private static final Duration HALF_HOUR = Duration.ofMinutes(30);

    private final SettingsService settings;
    private final Clock clock;

    OrderingPauseService(SettingsService settings, Clock clock) {
        this.settings = settings;
        this.clock = clock;
    }

    /** Counts from now, also when orders are paused already, so a double tap does not pause for longer. */
    @Transactional
    public RestaurantStatusResponse pause(Length length) {
        Instant now = clock.instant();
        Instant until = switch (length) {
            case HALF_HOUR -> now.plus(HALF_HOUR).truncatedTo(ChronoUnit.MINUTES);
            case TODAY -> settings.ordering().schedule().lastClosing(now).orElseThrow(() -> new ApiException(
                    HttpStatus.CONFLICT, "ALREADY_CLOSED", "The restaurant does not open again today."));
        };
        return save(until.toString(), now);
    }

    @Transactional
    public RestaurantStatusResponse resume() {
        return save("", clock.instant());
    }

    private RestaurantStatusResponse save(String until, Instant now) {
        settings.update(Map.of(SettingKey.ORDERS_PAUSED_UNTIL.key(), JsonNodeFactory.instance.stringNode(until)));
        return RestaurantStatusResponse.of(settings.ordering(), now);
    }
}
