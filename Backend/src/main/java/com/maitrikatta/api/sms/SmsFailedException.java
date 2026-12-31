package com.maitrikatta.api.sms;

import com.maitrikatta.api.common.ApiException;
import org.springframework.http.HttpStatus;

public class SmsFailedException extends ApiException {

    SmsFailedException() {
        super(HttpStatus.SERVICE_UNAVAILABLE, "SMS_FAILED",
                "We could not send a text message right now. Please try again in a few minutes.");
    }
}
