package com.maitrikatta.api.content;

import java.time.Instant;

/** {@code handledAt} and {@code handledBy} (a name) are null while the message waits for an answer. */
public record AdminContactMessageResponse(Long id, String name, String phone, String message, Instant createdAt,
                                          Instant handledAt, String handledBy) {
}
