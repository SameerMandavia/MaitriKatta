package com.maitrikatta.api.common;

import java.util.Optional;
import java.util.regex.Pattern;

/** Indian mobile numbers, stored as +91XXXXXXXXXX. */
public final class PhoneNumbers {

    private static final Pattern MOBILE = Pattern.compile("(?:\\+?91|0)?([6-9]\\d{9})");

    private PhoneNumbers() {
    }

    public static Optional<String> normalize(String input) {
        if (input == null) {
            return Optional.empty();
        }
        var matcher = MOBILE.matcher(input.replaceAll("[\\s()-]", ""));
        return matcher.matches() ? Optional.of("+91" + matcher.group(1)) : Optional.empty();
    }

    /** Leaves the last 4 digits of a stored number. An empty one, from a deleted account, stays empty. */
    public static String mask(String phone) {
        return phone.isEmpty() ? "" : "\u2022\u2022\u2022\u2022\u2022\u2022" + phone.substring(phone.length() - 4);
    }
}
