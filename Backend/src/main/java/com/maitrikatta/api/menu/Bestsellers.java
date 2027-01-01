package com.maitrikatta.api.menu;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * The dishes that customers bought most of lately. Only delivered orders count, so nobody can claim it for a dish. The
 * menu is read far more often than this changes, so each server remembers the answer for a while.
 */
@Component
class Bestsellers {

    private static final int MOST = 5;
    /** With fewer portions than this, one family's dinner would make a bestseller. */
    private static final int LEAST_SOLD = 5;
    private static final Duration PERIOD = Duration.ofDays(30);
    private static final Duration REMEMBERED = Duration.ofMinutes(10);

    private record Answer(Set<Long> dishIds, Instant from) {
    }

    private final JdbcClient jdbc;
    private final Clock clock;
    private volatile Answer latest;

    Bestsellers(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    Set<Long> dishIds() {
        Instant now = clock.instant();
        Answer answer = latest;
        if (answer == null || now.isBefore(answer.from) || now.isAfter(answer.from.plus(REMEMBERED))) {
            answer = new Answer(find(now), now);
            latest = answer;
        }
        return answer.dishIds;
    }

    /** By the time of ordering, because that has an index. */
    private Set<Long> find(Instant now) {
        return Set.copyOf(jdbc.sql("""
                        SELECT d.id
                          FROM orders o JOIN order_items i ON i.order_id = o.id JOIN dishes d ON d.id = i.dish_id
                         WHERE o.status = 'DELIVERED' AND o.placed_at >= :start AND d.active AND d.deleted_at IS NULL
                         GROUP BY d.id HAVING SUM(i.quantity) >= :least
                         ORDER BY SUM(i.quantity) DESC, d.id LIMIT :most""")
                .param("start", LocalDateTime.ofInstant(now.minus(PERIOD), ZoneOffset.UTC))
                .param("least", LEAST_SOLD).param("most", MOST).query(Long.class).list());
    }
}
