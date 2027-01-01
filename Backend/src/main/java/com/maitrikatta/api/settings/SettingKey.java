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

    MARATHI_NAME("marathiName", SettingType.text(0, 40), "मैत्री कट्टा"),
    LOGO_IMAGE_URL("logoImageUrl", SettingType.IMAGE, ""),
    TAGLINE("tagline", SettingType.text(1, 70), "Hot Indian food, delivered to your door"),

    FESTIVAL_LOOKS("festivalLooks", SettingType.looks(), "[]"),
    HOME_SECTIONS("homeSections", SettingType.sections(HomeSections.IDS), HomeSections.ALL_SHOWN),
    CATEGORIES_TITLE("categoriesTitle", SettingType.text(1, 60), "What are you hungry for?"),
    POPULAR_TITLE("popularTitle", SettingType.text(1, 60), "Popular right now"),
    OFFERS_TITLE("offersTitle", SettingType.text(1, 60), "Special offers"),
    STORY_TITLE("storyTitle", SettingType.text(1, 60), "What is a katta?"),
    TESTIMONIALS_TITLE("testimonialsTitle", SettingType.text(1, 60), "What people say"),
    VISIT_TITLE("visitTitle", SettingType.text(1, 60), "Visit us"),
    STORY_TEXT("storyText", SettingType.text(1, 2000), """
            In Marathi, a कट्टा (katta) is the low wall or stone step where friends stop to sit and talk. Nobody plans \
            it. Someone brings tea, someone brings samosas, and an hour goes by.

            मैत्री (maitri) means friendship. We named our kitchen after both, and we cook the food we would want to \
            share there."""),
    // Empty while the photo that came with the website is shown
    STORY_IMAGE_URL("storyImageUrl", SettingType.IMAGE, ""),
    STORY_IMAGE_TEXT("storyImageText", SettingType.text(0, 150), "Two cups of milky chai on a woven mat"),

    TRACKING_PLACED("trackingPlaced", SettingType.text(1, 60), "We have your order"),
    TRACKING_PREPARING("trackingPreparing", SettingType.text(1, 60), "Your food is being cooked"),
    TRACKING_OUT_FOR_DELIVERY("trackingOutForDelivery", SettingType.text(1, 60), "On its way to you"),
    TRACKING_DELIVERED("trackingDelivered", SettingType.text(1, 60), "Enjoy your food"),
    TRACKING_THANKS("trackingThanks", SettingType.text(0, 200), "Thank you for ordering from us."),

    SHARE_TITLE("shareTitle", SettingType.text(1, 60), "Indian food, delivered"),
    SHARE_TEXT("shareText", SettingType.text(1, 200), "Order curries, biryani, breads and sweets online. Cooked to "
            + "order, delivered to your door, and paid for in cash on delivery."),
    SHARE_IMAGE_URL("shareImageUrl", SettingType.IMAGE, ""),
    WHATSAPP_NUMBER("whatsappNumber", SettingType.optional(SettingType.phone()), ""),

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
    // For bigger trouble than a pause. Customers only see that the restaurant will be back, and orders are refused.
    WEBSITE_CLOSED("websiteClosed", SettingType.bool(), "false"),
    WEBSITE_CLOSED_TEXT("websiteClosedText", SettingType.text(0, 300), "We are taking a short break. Please look again soon."),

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

    boolean isImage() {
        return type == SettingType.IMAGE;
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
