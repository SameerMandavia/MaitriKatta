package com.maitrikatta.api.sales;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.DatabaseTime;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sums over many orders, so they are plain SQL. */
@Service
public class SalesService {

    private static final int MOST_DAYS = 366;
    /** There is one a day, and it may take a few tries. */
    private static final Duration BACKUP_LATE = Duration.ofHours(30);

    private static final String DELIVERED = """
             FROM orders o JOIN payments p ON p.order_id = o.id AND p.type = 'FOOD_COD'
            WHERE o.status = 'DELIVERED' AND o.delivered_at >= :start AND o.delivered_at < :end
            """;

    /** India is always 5:30 ahead of UTC. */
    private static final String DELIVERED_ON = "DATE(DATE_ADD(o.delivered_at, INTERVAL 330 MINUTE))";

    private final JdbcClient jdbc;
    private final Clock clock;

    SalesService(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public OverviewResponse overview(boolean owner) {
        LocalDate today = today();
        return jdbc.sql("""
                        SELECT (SELECT COUNT(*) FROM orders WHERE status = 'PLACED') AS new_orders,
                               (SELECT COUNT(*) FROM orders
                                 WHERE status IN ('PLACED', 'PREPARING', 'OUT_FOR_DELIVERY')) AS open_orders,
                               (SELECT COUNT(*) FROM contact_messages WHERE handled_at IS NULL) AS open_messages,
                               (SELECT COUNT(*) FROM reviews WHERE status = 'PENDING') AS new_reviews,
                               (SELECT COUNT(*) FROM dishes WHERE deleted_at IS NULL AND active
                                   AND stock_quantity <= low_stock_threshold) AS low_stock_dishes,
                               (SELECT COUNT(*) FROM problems WHERE :owner) AS problems,
                               (:owner AND NOT EXISTS (SELECT 1 FROM backups WHERE finished_at > :recent)) AS backup_late,
                               due.orders AS uncollected_orders, due.paise AS uncollected_paise,
                               today.orders AS delivered_today, today.paise AS sales_today_paise
                          FROM (SELECT COUNT(*) AS orders, COALESCE(SUM(p.amount_paise), 0) AS paise
                                  FROM payments p JOIN orders o ON o.id = p.order_id
                                 WHERE p.type = 'FOOD_COD' AND p.status = 'PENDING' AND o.status = 'DELIVERED') due,
                               (SELECT COUNT(*) AS orders, COALESCE(SUM(total_paise), 0) AS paise FROM orders
                                 WHERE status = 'DELIVERED' AND delivered_at >= :start AND delivered_at < :end) today
                        """)
                .params(period(today, today)).param("owner", owner)
                .param("recent", LocalDateTime.ofInstant(clock.instant().minus(BACKUP_LATE), ZoneOffset.UTC))
                .query(OverviewResponse.class).single();
    }

    /** Both days are included. Without them it is the last 7 days. */
    @Transactional(readOnly = true)
    public SalesResponse sales(LocalDate from, LocalDate to) {
        LocalDate last = to == null ? today() : to;
        LocalDate first = from == null ? last.minusDays(6) : from;
        check(first, last);
        Map<String, Object> period = period(first, last);
        var totals = jdbc.sql("""
                        SELECT COUNT(*) AS orders, COALESCE(SUM(o.total_paise), 0) AS sales_paise,
                               COALESCE(SUM(o.subtotal_paise), 0) AS dishes_paise,
                               COALESCE(SUM(o.discount_paise + o.money_off_paise), 0) AS discount_paise,
                               COALESCE(SUM(o.delivery_fee_paise), 0) AS delivery_fee_paise,
                               COALESCE(SUM(o.gst_paise), 0) AS gst_paise,
                               COALESCE(SUM(IF(p.status = 'PENDING', o.total_paise, 0)), 0) AS cash_due_paise
                        """ + DELIVERED).params(period).query(SalesResponse.Totals.class).single();
        long cancelled = jdbc.sql("""
                        SELECT COUNT(*) FROM orders
                         WHERE status = 'CANCELLED' AND cancelled_at >= :start AND cancelled_at < :end""")
                .params(period).query(Long.class).single();
        Map<LocalDate, SalesResponse.Day> busyDays = jdbc.sql("SELECT " + DELIVERED_ON + " AS day, COUNT(*) AS orders, "
                        + "SUM(o.total_paise) AS sales_paise" + DELIVERED + "GROUP BY day")
                .params(period).query(SalesResponse.Day.class).stream()
                .collect(Collectors.toMap(SalesResponse.Day::day, Function.identity()));
        List<SalesResponse.Day> days = first.datesUntil(last.plusDays(1))
                .map(day -> busyDays.getOrDefault(day, new SalesResponse.Day(day, 0, 0))).toList();
        List<SalesResponse.TopDish> topDishes = jdbc.sql("""
                        SELECT d.id AS dish_id, d.name, SUM(i.quantity) AS quantity,
                               SUM(i.line_total_paise) AS sales_paise
                          FROM orders o JOIN order_items i ON i.order_id = o.id JOIN dishes d ON d.id = i.dish_id
                         WHERE o.status = 'DELIVERED' AND o.delivered_at >= :start AND o.delivered_at < :end
                         GROUP BY d.id, d.name ORDER BY quantity DESC, sales_paise DESC, d.id LIMIT 5""")
                .params(period).query(SalesResponse.TopDish.class).list();
        return new SalesResponse(first, last, totals, cancelled, days, topDishes);
    }

    /** One line per delivered order, with nothing about the customer. Amounts are in rupees. */
    @Transactional(readOnly = true)
    public String csv(LocalDate from, LocalDate to) {
        check(from, to);
        return jdbc.sql("SELECT o.*, p.status AS cash, " + DELIVERED_ON + " AS day" + DELIVERED
                        + "ORDER BY o.delivered_at, o.id")
                .params(period(from, to))
                .query((row, index) -> String.join(",", row.getString("order_number"), row.getString("day"),
                        rupees(row.getLong("subtotal_paise")), rupees(row.getLong("discount_paise") + row.getLong("money_off_paise")),
                        row.getString("promo_code") == null ? "" : row.getString("promo_code"),
                        rupees(row.getLong("delivery_fee_paise")), row.getBigDecimal("gst_rate").toPlainString(),
                        rupees(row.getLong("gst_paise")), rupees(row.getLong("total_paise")),
                        "COLLECTED".equals(row.getString("cash")) ? "Yes" : "No"))
                .stream().collect(Collectors.joining("\r\n", "Order,Delivered on,Dishes,Discount,Promo code,"
                        + "Delivery fee,GST percent,GST,Total,Cash collected\r\n", "\r\n"));
    }

    /** The application clock runs on India time. */
    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private static Map<String, Object> period(LocalDate from, LocalDate to) {
        return Map.of("start", DatabaseTime.startOf(from), "end", DatabaseTime.startOf(to.plusDays(1)));
    }

    private static void check(LocalDate from, LocalDate to) {
        if (from.getYear() < 2000 || to.getYear() > 2100) {
            throw ApiException.validation(Map.of("from", "Check the year."));
        }
        if (to.isBefore(from)) {
            throw ApiException.validation(Map.of("to", "The last day cannot be before the first."));
        }
        if (ChronoUnit.DAYS.between(from, to) >= MOST_DAYS) {
            throw ApiException.validation(Map.of("to", "Choose at most one year."));
        }
    }

    private static String rupees(long paise) {
        return BigDecimal.valueOf(paise, 2).toPlainString();
    }
}
