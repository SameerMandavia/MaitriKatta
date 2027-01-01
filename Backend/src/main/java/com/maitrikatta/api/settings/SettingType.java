package com.maitrikatta.api.settings;

import com.maitrikatta.api.common.PhoneNumbers;
import com.maitrikatta.api.common.TextSanitizer;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DateTimeException;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** How one kind of setting is validated, stored as text, and returned as JSON. */
interface SettingType {

    /** Validates admin input and returns the text to store. Throws {@link InvalidSetting}. */
    String toStored(JsonNode input);

    /** Converts stored text to the value sent in API responses. */
    Object fromStored(String stored);

    class InvalidSetting extends RuntimeException {
        InvalidSetting(String message) {
            super(message);
        }
    }

    JsonMapper JSON = JsonMapper.builder().build();

    /** An uploaded photo. Empty, and null in responses, while there is none. */
    SettingType IMAGE = of(input -> {
        throw new InvalidSetting("Upload a photo instead.");
    }, stored -> stored.isEmpty() ? null : stored);

    static SettingType text(int minLength, int maxLength) {
        return of(input -> {
            require(input.isString(), "Enter text.");
            String value = TextSanitizer.multiLine(input.stringValue());
            require(value.length() >= minLength, "This cannot be empty.");
            require(value.length() <= maxLength, "Use at most " + maxLength + " characters.");
            return value;
        }, stored -> stored);
    }

    static SettingType pattern(String regex, String message) {
        Pattern pattern = Pattern.compile(regex);
        return of(input -> {
            require(input.isString(), message);
            String value = input.stringValue().strip();
            require(value.length() <= 300 && pattern.matcher(value).matches(), message);
            return value;
        }, stored -> stored);
    }

    static SettingType bool() {
        return of(input -> {
            require(input.isBoolean(), "Choose true or false.");
            return String.valueOf(input.booleanValue());
        }, Boolean::valueOf);
    }

    static SettingType integer(long min, long max) {
        return of(input -> {
            require(input.isIntegralNumber() && input.canConvertToLong()
                            && input.longValue() >= min && input.longValue() <= max,
                    "Enter a whole number from " + min + " to " + max + ".");
            return String.valueOf(input.longValue());
        }, Long::valueOf);
    }

    static SettingType decimal(String min, String max, int scale) {
        return of(input -> {
            String message = "Enter a number from " + min + " to " + max + " with at most " + scale
                    + " decimal places.";
            require(input.isNumber(), message);
            BigDecimal value = input.decimalValue();
            require(value.compareTo(new BigDecimal(min)) >= 0 && value.compareTo(new BigDecimal(max)) <= 0
                    && value.stripTrailingZeros().scale() <= scale, message);
            return value.setScale(scale, RoundingMode.UNNECESSARY).toPlainString();
        }, BigDecimal::new);
    }

    static SettingType instant() {
        return of(input -> {
            try {
                return Instant.parse(input.isString() ? input.stringValue() : "").toString();
            } catch (DateTimeException e) {
                throw new InvalidSetting("Enter a time such as 2027-01-04T06:30:00Z.");
            }
        }, Instant::parse);
    }

    /** Allows null or an empty string, both stored as an empty string and returned as null. */
    static SettingType optional(SettingType type) {
        return of(input -> input.isNull() || (input.isString() && input.stringValue().isBlank())
                        ? "" : type.toStored(input),
                stored -> stored.isEmpty() ? null : type.fromStored(stored));
    }

    static SettingType phone() {
        return of(input -> PhoneNumbers.normalize(input.isString() ? input.stringValue() : null)
                        .or(() -> landline(input))
                        .orElseThrow(() -> new InvalidSetting("Enter a valid Indian phone number.")),
                stored -> stored);
    }

    private static Optional<String> landline(JsonNode input) {
        String digits = input.isString() ? input.stringValue().replaceAll("[\\s()-]", "") : "";
        // STD code plus number is always 10 digits, written with a leading 0 or +91
        return digits.matches("(\\+91|0)[1-9]\\d{9}")
                ? Optional.of("+91" + digits.substring(digits.length() - 10))
                : Optional.empty();
    }

    /**
     * {@code {"MONDAY": [{"open": "11:00", "close": "15:00"}, ...], ...}} with all seven days.
     * An empty list means closed. A day's last slot may close after midnight, for example 18:00 to 01:00.
     */
    static SettingType openingHours() {
        return of(input -> {
            require(input.isObject() && input.size() == DayOfWeek.values().length,
                    "Give opening hours for all seven days.");
            ObjectNode result = JSON.createObjectNode();
            for (DayOfWeek day : DayOfWeek.values()) {
                JsonNode slots = input.get(day.name());
                require(slots != null && slots.isArray(), "Opening hours for " + day + " are missing.");
                result.set(day.name(), normalizeSlots(day, slots));
            }
            return JSON.writeValueAsString(result);
        }, JSON::readTree);
    }

    private static ArrayNode normalizeSlots(DayOfWeek day, JsonNode slots) {
        ArrayNode result = JSON.createArrayNode();
        LocalTime previousClose = null;
        boolean pastMidnight = false;
        for (JsonNode slot : slots) {
            LocalTime open = parseTime(day, slot.path("open"));
            LocalTime close = parseTime(day, slot.path("close"));
            require(!open.equals(close), day + ": opening and closing times are the same.");
            require(!pastMidnight && (previousClose == null || !open.isBefore(previousClose)),
                    day + ": time slots overlap or are out of order.");
            pastMidnight = close.isBefore(open);
            previousClose = close;
            result.addObject().put("open", open.toString()).put("close", close.toString());
        }
        return result;
    }

    private static LocalTime parseTime(DayOfWeek day, JsonNode node) {
        String message = day + ": use 24-hour times such as 11:00.";
        require(node.isString() && node.stringValue().matches("\\d{2}:\\d{2}"), message);
        try {
            return LocalTime.parse(node.stringValue());
        } catch (DateTimeException e) {
            throw new InvalidSetting(message);
        }
    }

    /** {@code [{"date": "2027-01-26", "reason": "Republic Day"}, ...]}, stored in date order. */
    static SettingType closedDays() {
        return of(input -> {
            require(input.isArray() && input.size() <= 100, "Give a list of at most 100 closed days.");
            TreeMap<LocalDate, String> days = new TreeMap<>();
            for (JsonNode entry : input) {
                String reason = TextSanitizer.singleLine(entry.path("reason").asString(""));
                require(reason.length() <= 100, "Use at most 100 characters for a reason.");
                try {
                    LocalDate date = LocalDate.parse(entry.path("date").asString(""));
                    require(days.put(date, reason) == null, date + " is listed twice.");
                } catch (DateTimeException e) {
                    throw new InvalidSetting("Use dates such as 2027-01-26.");
                }
            }
            ArrayNode result = JSON.createArrayNode();
            days.forEach((date, reason) -> result.addObject().put("date", date.toString()).put("reason", reason));
            return JSON.writeValueAsString(result);
        }, JSON::readTree);
    }

    /** {@code [{"id": "offers", "shown": true}, ...]} with every part of the homepage once. The first one cannot move. */
    static SettingType sections(List<String> ids) {
        return of(input -> {
            String message = "Give every part of the homepage once.";
            require(input.isArray() && input.size() == ids.size(), message);
            Set<String> seen = new HashSet<>();
            ArrayNode result = JSON.createArrayNode();
            for (JsonNode part : input) {
                String id = part.path("id").asString("");
                require(ids.contains(id) && seen.add(id) && part.path("shown").isBoolean(), message);
                result.addObject().put("id", id).put("shown", part.path("shown").booleanValue());
            }
            require(input.get(0).path("id").asString("").equals(ids.get(0)), message);
            return JSON.writeValueAsString(result);
        }, JSON::readTree);
    }

    /**
     * {@code [{"look": "holi", "on": true, "from": "2027-03-20", "to": "2027-03-23", "greeting": "Happy Holi!"}, ...]},
     * each look at most once. The website draws them, so which ones there are is up to it. A look that is off may lack
     * its days, and without a greeting the website uses its own.
     */
    static SettingType looks() {
        return of(input -> {
            require(input.isArray() && input.size() <= 50, "Give a list of at most 50 looks.");
            Set<String> seen = new HashSet<>();
            ArrayNode result = JSON.createArrayNode();
            for (JsonNode entry : input) {
                String look = entry.path("look").asString("");
                require(look.matches("[a-z][a-z-]{1,29}") && seen.add(look), "Give every look once.");
                require(entry.path("on").isBoolean(), "Say for every look whether it is on.");
                boolean on = entry.path("on").booleanValue();
                LocalDate from = parseDay(entry.path("from"), on);
                LocalDate to = parseDay(entry.path("to"), on);
                require(from == null || to == null || !to.isBefore(from), "The last day cannot be before the first.");
                String greeting = TextSanitizer.singleLine(entry.path("greeting").asString(""));
                require(greeting.length() <= 70, "Use at most 70 characters for a greeting.");
                result.addObject().put("look", look).put("on", on).put("from", from == null ? "" : from.toString())
                        .put("to", to == null ? "" : to.toString()).put("greeting", greeting);
            }
            return JSON.writeValueAsString(result);
        }, JSON::readTree);
    }

    private static LocalDate parseDay(JsonNode node, boolean needed) {
        String day = node.asString("");
        if (day.isEmpty() && !needed) {
            return null;
        }
        try {
            return LocalDate.parse(day);
        } catch (DateTimeException e) {
            throw new InvalidSetting("Choose the first and the last day of every look that is on.");
        }
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new InvalidSetting(message);
        }
    }

    private static SettingType of(Function<JsonNode, String> toStored,
                                  Function<String, Object> fromStored) {
        return new SettingType() {
            @Override
            public String toStored(JsonNode input) {
                return toStored.apply(input);
            }

            @Override
            public Object fromStored(String stored) {
                return fromStored.apply(stored);
            }
        };
    }
}
