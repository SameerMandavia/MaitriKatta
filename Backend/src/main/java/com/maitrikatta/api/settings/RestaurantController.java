package com.maitrikatta.api.settings;

import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/restaurant")
@Tag(name = "Restaurant status")
public class RestaurantController {

    private final SettingsService settings;
    private final Clock clock;

    public RestaurantController(SettingsService settings, Clock clock) {
        this.settings = settings;
        this.clock = clock;
    }

    @GetMapping("/status")
    RestaurantStatusResponse status() {
        return RestaurantStatusResponse.of(settings.ordering(), clock.instant());
    }

    /** Delivery times for scheduled orders. Empty when scheduling is switched off. */
    @GetMapping("/delivery-slots")
    List<Instant> deliverySlots() {
        return settings.ordering().deliverySlots(clock.instant());
    }
}
