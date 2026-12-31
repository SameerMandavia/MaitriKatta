package com.maitrikatta.api.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

record PasswordResetRequest(
        @NotBlank(message = "Enter your mobile number.") String phone,
        @NotBlank(message = "Enter the code from the text message.") @Size(max = 20) String code,
        @NotNull(message = "Enter a password.")
        @Size(min = 8, max = 72, message = "Use 8 to 72 characters.") String password) {

    @Override
    public String toString() {
        return "PasswordResetRequest[redacted]";
    }
}
