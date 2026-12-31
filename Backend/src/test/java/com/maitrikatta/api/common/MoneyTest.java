package com.maitrikatta.api.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class MoneyTest {

    @Test
    void percentagesRoundToTheNearestPaisa() {
        assertThat(Money.percentOf(24900, new BigDecimal("30"))).isEqualTo(7470);
        assertThat(Money.percentOf(333, new BigDecimal("50"))).isEqualTo(167); // 166.5
        assertThat(Money.percentOf(12345, new BigDecimal("12.5"))).isEqualTo(1543); // 1543.125
        assertThat(Money.percentOf(24900, BigDecimal.ZERO)).isZero();
    }

    @Test
    void formatsRupees() {
        assertThat(Money.format(24905)).isEqualTo("₹249.05");
        assertThat(Money.format(5)).isEqualTo("₹0.05");
    }
}
