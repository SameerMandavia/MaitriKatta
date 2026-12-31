package com.maitrikatta.api.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Money is held as integer paise. */
public final class Money {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private Money() {
    }

    /** For example 24950 becomes "₹249.50". */
    public static String format(long paise) {
        return "₹" + BigDecimal.valueOf(paise, 2).toPlainString();
    }

    /** Rounded to the nearest paisa, halves up. */
    public static long percentOf(long paise, BigDecimal percent) {
        return BigDecimal.valueOf(paise).multiply(percent).divide(HUNDRED, 0, RoundingMode.HALF_UP).longValueExact();
    }
}
