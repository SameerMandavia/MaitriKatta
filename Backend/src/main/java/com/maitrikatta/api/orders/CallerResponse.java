package com.maitrikatta.api.orders;

import com.maitrikatta.api.account.AddressResponse;
import java.util.List;

/**
 * What is known about somebody who calls. {@code customerId} and the saved addresses are only there with an account;
 * {@code lastAddress} is where the last order with this number went. Everything is empty for a new caller.
 */
public record CallerResponse(Long customerId, String name, boolean blocked, List<AddressResponse> addresses,
                             String lastAddress) {

    /** Keeps the customer's details out of logs. */
    @Override
    public String toString() {
        return "CallerResponse[redacted]";
    }
}
