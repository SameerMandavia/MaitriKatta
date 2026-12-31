package com.maitrikatta.api.promo;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class PromoCodeTest {

    private static final Instant NOW = Instant.parse("2027-01-04T10:00:00Z");

    @Test
    void discountsAreCappedAtTheSubtotal() {
        assertThat(percent("10").discountFor(24905)).isEqualTo(2491); // 2490.5 rounds up
        assertThat(percent("100").discountFor(24905)).isEqualTo(24905);
        assertThat(flat(5000, 0, null, null, true).discountFor(24900)).isEqualTo(5000);
        assertThat(flat(50000, 0, null, null, true).discountFor(24900)).isEqualTo(24900);
    }

    @Test
    void theMinimumOrderIsInclusive() {
        PromoCode promo = flat(5000, 20000, null, null, true);
        assertThat(promo.problemFor(19999, NOW)).hasValueSatisfying(m -> assertThat(m).contains("₹200.00"));
        assertThat(promo.problemFor(20000, NOW)).isEmpty();
    }

    @Test
    void expiryIsExclusive() {
        PromoCode promo = flat(5000, 0, null, NOW, true);
        assertThat(promo.problemFor(20000, NOW.minusMillis(1))).isEmpty();
        assertThat(promo.problemFor(20000, NOW)).hasValueSatisfying(m -> assertThat(m).contains("expired"));
    }

    @Test
    void stopsAtTheUsageLimitAndWhenDisabled() {
        PromoCode promo = flat(5000, 0, 1, null, true);
        assertThat(promo.problemFor(20000, NOW)).isEmpty();
        promo.countUse();
        assertThat(promo.problemFor(20000, NOW)).hasValueSatisfying(m -> assertThat(m).contains("fully used"));
        assertThat(flat(5000, 0, null, null, false).problemFor(20000, NOW)).isPresent();
    }

    private static PromoCode percent(String percent) {
        return promo(new PromoCodeRequest("TEST", DiscountType.PERCENT, new BigDecimal(percent), null, 0L, null, null,
                true));
    }

    private static PromoCode flat(long off, long minimum, Integer limit, Instant expires, boolean active) {
        return promo(new PromoCodeRequest("TEST", DiscountType.FLAT, null, off, minimum, limit, expires, active));
    }

    private static PromoCode promo(PromoCodeRequest request) {
        PromoCode promo = new PromoCode("TEST");
        promo.update(request);
        return promo;
    }
}
