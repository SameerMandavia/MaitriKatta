package com.maitrikatta.api.customers;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

final class CustomerRequests {

    private CustomerRequests() {
    }

    /** Only staff see the reason. */
    record Block(
            @NotBlank(message = "Say why you block this customer.")
            @Size(max = 300, message = "Use at most 300 characters.") String reason) {
    }
}
