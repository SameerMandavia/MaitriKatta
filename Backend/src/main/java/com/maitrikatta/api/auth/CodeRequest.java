package com.maitrikatta.api.auth;

import com.maitrikatta.api.sms.PhoneCodes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

record CodeRequest(
        @NotBlank(message = "Enter your mobile number.") String phone,
        @NotNull PhoneCodes.Purpose purpose,
        /** From Turnstile. Only needed when the server has its keys. */
        @Size(max = 2048) String robotToken) {

    @Override
    public String toString() {
        return "CodeRequest[" + purpose + "]";
    }
}
