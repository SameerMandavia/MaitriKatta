package com.maitrikatta.api.sms;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** For development: the messages appear in the log. Refused in production, where a code in a log would be a leak. */
@Component
@Profile("!prod")
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "fake")
class FakeSms implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(FakeSms.class);

    @Override
    public boolean isOn() {
        return true;
    }

    @Override
    public void sendCode(String phone, String code) {
        log.info("Text message to a number ending in {}: your code is {}", end(phone), code);
    }

    @Override
    public void sendOrderUpdate(String phone, String orderNumber, String news) {
        log.info("Text message to a number ending in {}: your order {} {}", end(phone), orderNumber, news);
    }

    private static String end(String phone) {
        return phone.substring(phone.length() - 4);
    }
}
