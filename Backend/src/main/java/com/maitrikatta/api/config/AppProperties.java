package com.maitrikatta.api.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app")
public record AppProperties(
        @Valid @NotNull Jwt jwt,
        @Valid @NotNull Cookie cookie,
        @Valid @NotNull Cors cors,
        @Valid @NotNull Uploads uploads,
        @Valid @NotNull Geocoding geocoding,
        @Valid @NotNull Push push,
        @Valid @NotNull Sms sms,
        @Valid @NotNull Robots robots,
        @NotBlank String contentSecurityPolicy,
        @NotNull AdminSeed adminSeed) {

    public record Jwt(
            @NotNull @Size(min = 32, message = "JWT_SECRET must be at least 32 characters") String secret,
            @NotNull Duration ttl) {
    }

    public record Cookie(@NotBlank String name, boolean secure, @NotBlank String sameSite) {
    }

    public record Cors(@NotEmpty List<String> allowedOrigins) {
    }

    public record Uploads(@NotNull Path dir, @NotBlank String publicUrl) {
    }

    public record Geocoding(@NotBlank String provider, @NotBlank String nominatimUrl, @NotBlank String userAgent) {
    }

    /** VAPID keys. Alerts are off while they are empty. */
    public record Push(@NotNull String publicKey, @NotNull String privateKey, @NotNull String contact) {

        public boolean isOn() {
            return !publicKey.isBlank() || !privateKey.isBlank();
        }
    }

    /** {@code provider} is "off", "fake" or "msg91". An unknown one stops the start. */
    public record Sms(@NotBlank String provider, @NotNull String msg91AuthKey, @NotNull String msg91CodeTemplate,
                      @NotNull String msg91OrderTemplate) {

        @Override
        public String toString() {
            return "Sms[" + provider + "]";
        }
    }

    /** Keys of Cloudflare Turnstile. The check is off while they are empty. */
    public record Robots(@NotNull String siteKey, @NotNull String secretKey) {

        public boolean isOn() {
            return !siteKey.isBlank();
        }

        @Override
        public String toString() {
            return "Robots[" + (isOn() ? "on" : "off") + "]";
        }
    }

    public record AdminSeed(String name, String email, String password) {
    }
}
