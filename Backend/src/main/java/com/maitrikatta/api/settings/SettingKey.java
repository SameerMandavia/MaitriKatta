package com.maitrikatta.api.settings;

import java.time.DayOfWeek;
import java.util.Arrays;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Every admin-editable setting with its type and default. The database only holds settings an admin
 * has changed. Money settings are in paise and their names end in "Paise".
 */
public enum SettingKey {

    RESTAURANT_NAME("restaurantName", SettingType.text(1, 100), "Maitri Katta"),
    ANNOUNCEMENT_TEXT("announcementText", SettingType.text(0, 200), "Free delivery within 1 km of the restaurant"),

    RESTAURANT_ADDRESS("restaurantAddress", SettingType.text(0, 300), ""),
    // No default: a made-up location would silently produce wrong delivery fees.
    RESTAURANT_LATITUDE("restaurantLatitude", SettingType.optional(SettingType.decimal("6", "38", 6)), ""),
    RESTAURANT_LONGITUDE("restaurantLongitude", SettingType.optional(SettingType.decimal("68", "98", 6)), ""),
    RESTAURANT_PHONE("restaurantPhone", SettingType.optional(SettingType.phone()), ""),
    FSSAI_NUMBER("fssaiNumber", SettingType.optional(
            SettingType.pattern("\\d{14}", "An FSSAI licence number has 14 digits.")), ""),
    GSTIN("gstin", SettingType.optional(
            SettingType.pattern("\\d{2}[A-Z]{5}\\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]", "Enter a valid 15-character GSTIN.")), ""),
    INSTAGRAM_URL("instagramUrl", SettingType.optional(httpsUrl()), ""),
    FACEBOOK_URL("facebookUrl", SettingType.optional(httpsUrl()), ""),

    OPENING_HOURS("openingHours", SettingType.openingHours(), everyDay("11:00", "23:00")),
    CLOSED_DAYS("closedDays", SettingType.closedDays(), "[]"),
    SCHEDULED_ORDERS_ENABLED("scheduledOrdersEnabled", SettingType.bool(), "false"),
    // Written by the pause button. An empty value, or a time that has passed, means that orders are accepted.
    ORDERS_PAUSED_UNTIL("ordersPausedUntil", SettingType.optional(SettingType.instant()), ""),

    FREE_DELIVERY_RADIUS_KM("freeDeliveryRadiusKm", SettingType.decimal("0", "50", 2), "1.00"),
    DELIVERY_FEE_PER_KM_PAISE("deliveryFeePerKmPaise", SettingType.integer(0, 100_000), "1000"),
    MAX_DELIVERY_RADIUS_KM("maxDeliveryRadiusKm", SettingType.decimal("0.1", "50", 2), "5.00"),
    MIN_ORDER_VALUE_PAISE("minOrderValuePaise", SettingType.integer(0, 10_000_000), "19900"),
    MAX_QUANTITY_PER_ITEM("maxQuantityPerItem", SettingType.integer(1, 100), "10"),
    ESTIMATED_DELIVERY_MINUTES("estimatedDeliveryMinutes", SettingType.integer(5, 240), "35"),
    CANCELLATION_FEE_PERCENT("cancellationFeePercent", SettingType.decimal("0", "100", 2), "30.00"),
    GST_RATE_PERCENT("gstRatePercent", SettingType.decimal("0", "28", 2), "0.00");

    private static final Map<String, SettingKey> BY_KEY =
            Arrays.stream(values()).collect(Collectors.toMap(SettingKey::key, Function.identity()));

    private final String key;
    private final SettingType type;
    private final String defaultValue;

    SettingKey(String key, SettingType type, String defaultValue) {
        this.key = key;
        this.type = type;
        this.defaultValue = defaultValue;
    }

    public String key() {
        return key;
    }

    SettingType type() {
        return type;
    }

    String defaultValue() {
        return defaultValue;
    }

    /** Null when there is no such setting. */
    static SettingKey find(String key) {
        return BY_KEY.get(key);
    }

    private static SettingType httpsUrl() {
        return SettingType.pattern("https://[^\\s\"'<>]+", "Enter a link that starts with https://");
    }

    private static String everyDay(String open, String close) {
        return Arrays.stream(DayOfWeek.values())
                .map(day -> "\"%s\":[{\"open\":\"%s\",\"close\":\"%s\"}]".formatted(day, open, close))
                .collect(Collectors.joining(",", "{", "}"));
    }
}
