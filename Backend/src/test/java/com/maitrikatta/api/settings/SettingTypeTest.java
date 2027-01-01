package com.maitrikatta.api.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.maitrikatta.api.settings.SettingType.InvalidSetting;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

class SettingTypeTest {

    @ParameterizedTest
    @EnumSource(SettingKey.class)
    void everyDefaultIsReadableAndValid(SettingKey key) {
        if (key.isImage()) { // only an upload may set these
            assertThat(key.type().fromStored(key.defaultValue())).isNull();
            assertThatThrownBy(() -> store(key, "\"https://evil.example/x.jpg\""))
                    .isInstanceOf(SettingType.InvalidSetting.class);
            return;
        }
        Object value = key.type().fromStored(key.defaultValue());
        assertThat(store(key, SettingType.JSON.writeValueAsString(value))).isEqualTo(key.defaultValue());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "CANCELLATION_FEE_PERCENT   | 12.5            | 12.50",
            "MIN_ORDER_VALUE_PAISE      | 25000           | 25000",
            "RESTAURANT_PHONE           | \"98123 45678\" | +919812345678",
            "RESTAURANT_PHONE           | \"020-26123456\"| +912026123456",
            "RESTAURANT_LATITUDE        | null            | ''",
            "FSSAI_NUMBER               | \"\"            | ''",
            "GSTIN                      | \"27AAPFU0939F1ZV\" | 27AAPFU0939F1ZV"})
    void normalizesValidValues(SettingKey key, String json, String stored) {
        assertThat(store(key, json)).isEqualTo(stored);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "CANCELLATION_FEE_PERCENT   | 100.01",
            "CANCELLATION_FEE_PERCENT   | -1",
            "CANCELLATION_FEE_PERCENT   | 12.345",
            "CANCELLATION_FEE_PERCENT   | \"30\"",
            "MIN_ORDER_VALUE_PAISE      | 199.5",
            "MIN_ORDER_VALUE_PAISE      | null",
            "MAX_QUANTITY_PER_ITEM      | 0",
            "SCHEDULED_ORDERS_ENABLED   | \"yes\"",
            "RESTAURANT_NAME            | \"  \"",
            "FSSAI_NUMBER               | \"123\"",
            "INSTAGRAM_URL              | \"javascript:alert(1)\"",
            "CLOSED_DAYS                | [{\"date\":\"26-01-2027\"}]",
            "CLOSED_DAYS                | [{\"date\":\"2027-01-26\"},{\"date\":\"2027-01-26\"}]",
            "OPENING_HOURS              | {\"MONDAY\":[]}"})
    void rejectsInvalidValues(SettingKey key, String json) {
        assertThatThrownBy(() -> store(key, json)).isInstanceOf(InvalidSetting.class);
    }

    @Test
    void acceptsSplitShiftsAndClosingAfterMidnight() {
        String stored = store(SettingKey.OPENING_HOURS, week("""
                [{"open":"11:00","close":"15:00"},{"open":"18:00","close":"01:00"}]"""));
        assertThat(stored).startsWith(
                "{\"MONDAY\":[{\"open\":\"11:00\",\"close\":\"15:00\"},{\"open\":\"18:00\",\"close\":\"01:00\"}]");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "[{\"open\":\"11:00\",\"close\":\"15:00\"},{\"open\":\"14:00\",\"close\":\"20:00\"}]",
            "[{\"open\":\"18:00\",\"close\":\"01:00\"},{\"open\":\"19:00\",\"close\":\"20:00\"}]",
            "[{\"open\":\"11:00\",\"close\":\"11:00\"}]",
            "[{\"open\":\"25:00\",\"close\":\"26:00\"}]",
            "[{\"open\":\"9am\",\"close\":\"5pm\"}]"})
    void rejectsImpossibleSlots(String mondaySlots) {
        assertThatThrownBy(() -> store(SettingKey.OPENING_HOURS, week(mondaySlots)))
                .isInstanceOf(InvalidSetting.class).hasMessageContaining("MONDAY");
    }

    private static String store(SettingKey key, String json) {
        return key.type().toStored(SettingType.JSON.readTree(json));
    }

    private static String week(String mondaySlots) {
        return """
                {"MONDAY":%s,"TUESDAY":[],"WEDNESDAY":[],"THURSDAY":[],"FRIDAY":[],"SATURDAY":[],"SUNDAY":[]}"""
                .formatted(mondaySlots);
    }
}
