package com.maitrikatta.api.orders;

import com.maitrikatta.api.config.ClockConfig;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.format.DateTimeFormatter;

/** Numbers such as MK-270126-7KQ4X: short enough to read out on the phone, without revealing daily sales. */
final class OrderNumbers {

    private static final String ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O or 1/I
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyMMdd").withZone(ClockConfig.INDIA);
    private static final SecureRandom RANDOM = new SecureRandom();

    private OrderNumbers() {
    }

    static String random(Instant now) {
        StringBuilder number = new StringBuilder("MK-").append(DATE.format(now)).append('-');
        for (int i = 0; i < 5; i++) {
            number.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return number.toString();
    }
}
