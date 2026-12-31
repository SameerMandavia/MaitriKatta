package com.maitrikatta.api.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ClockConfig {

    /** Opening hours and business days follow this zone, whatever the server's own time zone is. */
    public static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    @Bean
    Clock clock() {
        return Clock.system(INDIA);
    }
}
