package com.maitrikatta.api.auth;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Enter your name.")
        @Size(max = 100, message = "Use at most 100 characters.") String name,

        @NotBlank(message = "Enter your mobile number.") String phone,

        @NotNull(message = "Enter a password.")
        @Size(min = 8, max = 72, message = "Use 8 to 72 characters.") String password,

        @AssertTrue(message = "Please accept the terms and privacy policy.") boolean consent,

        /** From a text message. Only needed when the server sends those. */
        @Size(max = 20) String code) {

    /** Records print every field by default, which could put the password in a log. */
    @Override
    public String toString() {
        return "RegisterRequest[redacted]";
    }
}
