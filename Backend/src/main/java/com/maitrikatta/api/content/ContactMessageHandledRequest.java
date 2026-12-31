package com.maitrikatta.api.content;

import jakarta.validation.constraints.NotNull;

/** False puts a message back among the open ones. */
public record ContactMessageHandledRequest(
        @NotNull(message = "Say whether the message was answered.") Boolean handled) {
}
