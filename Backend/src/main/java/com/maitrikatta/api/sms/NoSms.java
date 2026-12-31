package com.maitrikatta.api.sms;

import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "off")
class NoSms implements SmsSender {

    NoSms() {
        LoggerFactory.getLogger(NoSms.class).warn("SMS_PROVIDER is off: phone numbers are not checked at sign-up, "
                + "and customers cannot reset a forgotten password.");
    }

    @Override
    public boolean isOn() {
        return false;
    }

    @Override
    public void sendCode(String phone, String code) {
        throw new SmsFailedException();
    }

    @Override
    public void sendOrderUpdate(String phone, String orderNumber, String news) {
        // Customers follow their order on the website
    }
}
