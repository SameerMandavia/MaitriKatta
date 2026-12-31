package com.maitrikatta.api.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code login} is a mobile number for customers and an email address for admins. */
public record LoginRequest(
        @NotBlank(message = "Enter your mobile number or email.") @Size(max = 190) String login,
        @NotBlank(message = "Enter your password.") @Size(max = 200) String password) {

    @Override
    public String toString() {
        return "LoginRequest[redacted]";
    }
}
