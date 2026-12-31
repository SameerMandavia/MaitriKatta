package com.maitrikatta.api.account;

import com.maitrikatta.api.delivery.DeliveryAddress;

/** {@code preferred} is true for the one address that checkout offers first. */
public record AddressResponse(Long id, String label, DeliveryAddress address, boolean preferred) {
}
