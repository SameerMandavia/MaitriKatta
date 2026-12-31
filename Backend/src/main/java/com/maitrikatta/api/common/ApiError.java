package com.maitrikatta.api.common;

import java.time.Instant;
import java.util.Map;
import org.springframework.http.HttpStatusCode;

/** The single error shape returned by every endpoint. Clients branch on {@code code}. */
public record ApiError(Instant timestamp, int status, String code, String message, String path,
                       Map<String, String> fieldErrors) {

    public static ApiError of(HttpStatusCode status, String code, String message, String path) {
        return of(status, code, message, path, Map.of());
    }

    public static ApiError of(HttpStatusCode status, String code, String message, String path,
                              Map<String, String> fieldErrors) {
        return new ApiError(Instant.now(), status.value(), code, message, path, fieldErrors);
    }
}
