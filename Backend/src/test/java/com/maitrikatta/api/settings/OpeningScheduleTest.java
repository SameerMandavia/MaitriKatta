package com.maitrikatta.api.settings;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class OpeningScheduleTest {

    // 4 January 2027 is a Monday. Monday has two shifts, Friday runs past midnight, other days are closed.
    private final OpeningSchedule schedule = schedule("[]");

    @Test
    void openIncludesTheFirstMinuteAndExcludesTheLast() {
        assertThat(schedule.isOpen(at("2027-01-04T10:59:59"))).isFalse();
        assertThat(schedule.isOpen(at("2027-01-04T11:00"))).isTrue();
        assertThat(schedule.isOpen(at("2027-01-04T15:00"))).isFalse();
        assertThat(schedule.isOpen(at("2027-01-04T18:00"))).isTrue();
        assertThat(schedule.isOpen(at("2027-01-05T12:00"))).isFalse();
    }

    @Test
    void aSlotPastMidnightCoversTheNextMorning() {
        assertThat(schedule.isOpen(at("2027-01-08T23:59"))).isTrue();
        assertThat(schedule.isOpen(at("2027-01-09T00:59"))).isTrue();
        assertThat(schedule.isOpen(at("2027-01-09T01:00"))).isFalse();
    }

    @Test
    void closedDaysOnlyRemoveSlotsThatStartOnThem() {
        OpeningSchedule closed = schedule("[{\"date\":\"2027-01-04\"},{\"date\":\"2027-01-09\"}]");
        assertThat(closed.isOpen(at("2027-01-04T12:00"))).isFalse();
        assertThat(closed.isOpen(at("2027-01-09T00:30"))).isTrue();
        assertThat(closed.nextOpening(at("2027-01-04T09:00"))).contains(at("2027-01-08T18:00"));
    }

    @Test
    void findsTheNextOpening() {
        assertThat(schedule.nextOpening(at("2027-01-04T15:30"))).contains(at("2027-01-04T18:00"));
        assertThat(schedule.nextOpening(at("2027-01-09T02:00"))).contains(at("2027-01-11T11:00"));
        assertThat(new OpeningSchedule(json(week("[]", "[]")), json("[]")).nextOpening(at("2027-01-04T12:00")))
                .isEmpty();
    }

    @Test
    void deliverySlotsLeaveTimeToCookAndDeliver() {
        List<Instant> slots = schedule.deliverySlots(at("2027-01-04T13:10"), Duration.ofMinutes(35), 3);
        assertThat(slots).startsWith(at("2027-01-04T14:00"), at("2027-01-04T14:30"), at("2027-01-04T15:00"),
                at("2027-01-04T19:00")); // 18:30 would leave only 30 minutes after opening
        assertThat(slots).doesNotContain(at("2027-01-04T13:30")).last().isEqualTo(at("2027-01-04T22:00"));
    }

    @Test
    void theLastClosingOfALateEveningIsAfterMidnight() {
        OpeningSchedule late = new OpeningSchedule(json(week("""
                [{"open":"11:00","close":"15:00"},{"open":"18:00","close":"01:00"}]""", "[]")), json("[]"));
        assertThat(late.lastClosing(at("2027-01-04T12:00"))).contains(at("2027-01-05T01:00"));
        assertThat(late.lastClosing(at("2027-01-05T00:30"))).contains(at("2027-01-05T01:00"));
        assertThat(late.lastClosing(at("2027-01-05T01:00"))).isEmpty(); // Tuesday is a closed day
    }

    private static OpeningSchedule schedule(String closedDays) {
        return new OpeningSchedule(json(week("""
                [{"open":"11:00","close":"15:00"},{"open":"18:00","close":"22:00"}]""",
                "[{\"open\":\"18:00\",\"close\":\"01:00\"}]")), json(closedDays));
    }

    private static String week(String monday, String friday) {
        return """
                {"MONDAY":%s,"TUESDAY":[],"WEDNESDAY":[],"THURSDAY":[],"FRIDAY":%s,"SATURDAY":[],"SUNDAY":[]}"""
                .formatted(monday, friday);
    }

    private static JsonNode json(String text) {
        return SettingType.JSON.readTree(text);
    }

    private static Instant at(String indianTime) {
        return LocalDateTime.parse(indianTime).atZone(ZoneId.of("Asia/Kolkata")).toInstant();
    }
}
