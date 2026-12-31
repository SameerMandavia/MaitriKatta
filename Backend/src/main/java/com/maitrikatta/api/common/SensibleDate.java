package com.maitrikatta.api.common;

import java.time.Instant;
import java.util.Map;

/** Catches mistyped years, some of which the database could not even store. */
public final class SensibleDate {

    private static final Instant EARLIEST = Instant.parse("2000-01-01T00:00:00Z");
    private static final Instant LATEST = Instant.parse("2100-01-01T00:00:00Z");

    private SensibleDate() {
    }

    /** Null passes, because some dates are optional. */
    public static void require(String field, Instant date) {
        if (date != null && (date.isBefore(EARLIEST) || date.isAfter(LATEST))) {
            throw ApiException.validation(Map.of(field, "Check the year of this date."));
        }
    }
}
