package com.maitrikatta.api.security;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.config.AppProperties;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Cloudflare Turnstile. The browser proves that it is not a script, mostly without asking the visitor anything, and
 * gets a token that works once. Off while the keys are empty.
 */
@Component
public class RobotCheck {

    private static final Logger log = LoggerFactory.getLogger(RobotCheck.class);

    private final AppProperties.Robots config;
    private final RestClient client;

    @Autowired
    RobotCheck(AppProperties properties) {
        this(properties.robots(), clientWithTimeouts());
        if (!config.isOn() && !"off".equals(properties.sms().provider())) {
            log.warn("Text messages are on without TURNSTILE keys, so scripts can use up the codes of an hour.");
        }
    }

    RobotCheck(AppProperties.Robots config, RestClient.Builder client) {
        if (config.siteKey().isBlank() != config.secretKey().isBlank()) {
            throw new IllegalStateException("Set both TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY, or neither.");
        }
        this.config = config;
        this.client = client.baseUrl("https://challenges.cloudflare.com/turnstile/v0").build();
    }

    private static RestClient.Builder clientWithTimeouts() {
        var factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(5));
        return RestClient.builder().requestFactory(factory);
    }

    /** What the website needs to run the check, or null while it is off. */
    public String siteKey() {
        return config.isOn() ? config.siteKey() : null;
    }

    /** Customers can go on when Cloudflare itself cannot be reached. The limits on messages still hold then. */
    public void check(String token) {
        if (!config.isOn()) {
            return;
        }
        if (token == null || token.isBlank()) {
            throw refused();
        }
        Map<?, ?> answer;
        try {
            answer = client.post().uri("/siteverify").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("secret", config.secretKey(), "response", token)).retrieve().body(Map.class);
        } catch (RestClientException e) {
            log.warn("Turnstile could not be asked, so a visitor was let through: {}", e.getClass().getSimpleName());
            return;
        }
        if (answer == null || !Boolean.TRUE.equals(answer.get("success"))) {
            log.info("Turnstile refused a visitor: {}", answer == null ? "no answer" : answer.get("error-codes"));
            throw refused();
        }
    }

    private static ApiException refused() {
        return new ApiException(HttpStatus.FORBIDDEN, "ROBOT_CHECK",
                "We could not check that you are not a robot. Please try again.");
    }
}
