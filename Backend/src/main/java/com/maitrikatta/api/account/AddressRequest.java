package com.maitrikatta.api.account;

import com.maitrikatta.api.delivery.DeliveryAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** {@code preferred} may be left out. The first address is always the preferred one. */
public record AddressRequest(
        @Size(max = 50, message = "Use at most 50 characters.") String label,
        @NotNull(message = "Enter an address.") @Valid DeliveryAddress address,
        Boolean preferred) {
}
