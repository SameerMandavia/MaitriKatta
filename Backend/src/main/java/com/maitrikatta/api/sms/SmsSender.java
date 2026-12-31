package com.maitrikatta.api.sms;

/** Sends text messages to Indian mobile numbers, given as +91XXXXXXXXXX. Chosen with SMS_PROVIDER. */
public interface SmsSender {

    /** While off, customers sign up without proving their number, and there is no password reset. */
    boolean isOn();

    /** Fails with {@link SmsFailedException} when the provider did not take the message. */
    void sendCode(String phone, String code);

    /** Such as "Your order MK-1 is on its way." {@code news} is the part after the number. */
    void sendOrderUpdate(String phone, String orderNumber, String news);
}
