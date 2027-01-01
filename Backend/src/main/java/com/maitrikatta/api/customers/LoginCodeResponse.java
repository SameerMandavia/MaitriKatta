package com.maitrikatta.api.customers;

/** {@code code} is null when it went to the customer as a text message, so that staff never see it. */
public record LoginCodeResponse(String code) {

    @Override
    public String toString() {
        return "LoginCodeResponse[redacted]";
    }
}
