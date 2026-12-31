package com.maitrikatta.api.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class PhoneNumbersTest {

    @ParameterizedTest
    @ValueSource(strings = {"9812345678", "09812345678", "919812345678", "+91 98123 45678", "(+91) 98123-45678"})
    void normalizesEveryCommonFormat(String input) {
        assertThat(PhoneNumbers.normalize(input)).contains("+919812345678");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "981234567", "98123456789", "5812345678", "+1 9812345678", "98123x5678"})
    void rejectsEverythingElse(String input) {
        assertThat(PhoneNumbers.normalize(input)).isEmpty();
    }
}
