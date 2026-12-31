package com.maitrikatta.api.settings;

import com.maitrikatta.api.config.ClockConfig;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import tools.jackson.databind.JsonNode;

/**
 * Weekly opening hours minus closed days. A slot belongs to the day it starts on: a Friday slot that
 * runs past midnight still counts when Saturday is a closed day.
 */
public final class OpeningSchedule {

    private static final int SEARCH_DAYS = 400;
    private static final Duration SLOT_STEP = Duration.ofMinutes(30);

    private record Slot(LocalTime open, LocalTime close) {
    }

    private record Period(Instant open, Instant close) {
        boolean contains(Instant time) {
            return !time.isBefore(open) && time.isBefore(close);
        }
    }

    private final Map<DayOfWeek, List<Slot>> week = new EnumMap<>(DayOfWeek.class);
    private final Set<LocalDate> closedDays = new HashSet<>();

    /** Takes the JSON validated and stored by {@link SettingType#openingHours} and {@link SettingType#closedDays}. */
    OpeningSchedule(JsonNode openingHours, JsonNode closedDays) {
        for (DayOfWeek day : DayOfWeek.values()) {
            List<Slot> slots = new ArrayList<>();
            for (JsonNode slot : openingHours.path(day.name())) {
                slots.add(new Slot(LocalTime.parse(slot.path("open").asString()),
                        LocalTime.parse(slot.path("close").asString())));
            }
            week.put(day, slots);
        }
        for (JsonNode day : closedDays) {
            this.closedDays.add(LocalDate.parse(day.path("date").asString()));
        }
    }

    public boolean isOpen(Instant now) {
        LocalDate today = today(now);
        return periods(today.minusDays(1)).stream().anyMatch(p -> p.contains(now))
                || periods(today).stream().anyMatch(p -> p.contains(now));
    }

    /** The next time the doors open after {@code now}. Empty when no opening is planned. */
    public Optional<Instant> nextOpening(Instant now) {
        LocalDate today = today(now);
        for (int i = 0; i < SEARCH_DAYS; i++) {
            for (Period period : periods(today.plusDays(i))) {
                if (period.open().isAfter(now)) {
                    return Optional.of(period.open());
                }
            }
        }
        return Optional.empty();
    }

    /** When the doors close for the last time today. Empty when that has passed, or on a closed day. */
    Optional<Instant> lastClosing(Instant now) {
        LocalDate today = today(now);
        // Shortly after midnight it may still be yesterday's evening
        boolean lateNight = periods(today.minusDays(1)).stream().anyMatch(p -> p.contains(now));
        return periods(lateNight ? today.minusDays(1) : today).stream().map(Period::close)
                .max(Comparator.naturalOrder()).filter(now::isBefore);
    }

    /** Delivery times customers can choose, every 30 minutes, leaving {@code leadTime} to cook and deliver. */
    public List<Instant> deliverySlots(Instant now, Duration leadTime, int days) {
        TreeSet<Instant> slots = new TreeSet<>();
        LocalDate today = today(now);
        for (int i = -1; i < days; i++) {
            for (Period period : periods(today.plusDays(i))) {
                for (Instant t = period.open(); !t.isAfter(period.close()); t = t.plus(SLOT_STEP)) {
                    if (!t.isBefore(now.plus(leadTime)) && !t.isBefore(period.open().plus(leadTime))) {
                        slots.add(t);
                    }
                }
            }
        }
        return List.copyOf(slots);
    }

    private List<Period> periods(LocalDate date) {
        if (closedDays.contains(date)) {
            return List.of();
        }
        return week.get(date.getDayOfWeek()).stream().map(slot -> {
            LocalDate closeDate = slot.close().isAfter(slot.open()) ? date : date.plusDays(1);
            return new Period(ZonedDateTime.of(date, slot.open(), ClockConfig.INDIA).toInstant(),
                    ZonedDateTime.of(closeDate, slot.close(), ClockConfig.INDIA).toInstant());
        }).toList();
    }

    private static LocalDate today(Instant now) {
        return LocalDate.ofInstant(now, ClockConfig.INDIA);
    }
}
