package com.maitrikatta.api.content;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContactMessageRequest(
        @NotBlank(message = "Enter your name.") @Size(max = 100, message = "Use at most 100 characters.") String name,
        @NotBlank(message = "Enter your mobile number.") String phone,
        @NotBlank(message = "Write a message.")
        @Size(max = 2000, message = "Use at most 2,000 characters.") String message) {

    /** Keeps the sender's details out of logs. */
    @Override
    public String toString() {
        return "ContactMessageRequest[redacted]";
    }
}
