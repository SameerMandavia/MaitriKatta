package com.maitrikatta.api.common;

import com.maitrikatta.api.config.ClockConfig;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

/** DATETIME columns hold UTC. Hibernate converts them by itself; plain SQL needs these. */
public final class DatabaseTime {

    private DatabaseTime() {
    }

    /** The moment a day starts in India, as a query parameter. */
    public static LocalDateTime startOf(LocalDate indiaDay) {
        return LocalDateTime.ofInstant(indiaDay.atStartOfDay(ClockConfig.INDIA).toInstant(), ZoneOffset.UTC);
    }

    public static Instant read(ResultSet row, String column) throws SQLException {
        LocalDateTime time = row.getObject(column, LocalDateTime.class);
        return time == null ? null : time.toInstant(ZoneOffset.UTC);
    }
}
