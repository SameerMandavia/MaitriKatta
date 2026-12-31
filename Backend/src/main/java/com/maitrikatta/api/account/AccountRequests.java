package com.maitrikatta.api.account;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

final class AccountRequests {

    private AccountRequests() {
    }

    record Details(
            @NotBlank(message = "Enter your name.")
            @Size(max = 100, message = "Use at most 100 characters.") String name) {
    }

    /** The password shows that it is really the owner who asks. */
    record Deletion(@NotBlank(message = "Enter your password.") @Size(max = 200) String password) {

        @Override
        public String toString() {
            return "Deletion[redacted]";
        }
    }
}
