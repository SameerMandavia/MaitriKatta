package com.maitrikatta.api.push;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.orders.OrderAlert;
import com.maitrikatta.api.problems.ProblemAlert;
import com.maitrikatta.api.problems.ProblemLog.Source;
import com.maitrikatta.api.user.RoleName;
import jakarta.annotation.PreDestroy;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

/** Alerts the phones and computers of staff, also while the dashboard is closed. Off until there are keys for it. */
@Service
public class PushService {

    private static final Logger log = LoggerFactory.getLogger(PushService.class);
    private static final Duration NEWS = Duration.ofMinutes(2);
    /** One alert for each kind of problem in this time, so that nobody can make phones ring all day. */
    private static final Duration PROBLEMS_QUIET = Duration.ofHours(1);
    private static final List<String> HEAR_ORDERS = List.of("ADMIN", "MANAGER", "KITCHEN");
    private static final List<String> HEAR_PROBLEMS = List.of("ADMIN");

    private final JdbcClient jdbc;
    private final PushKeys keys;
    private final PushSender sender;
    private final Clock clock;
    private final ThreadPoolExecutor worker = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100), task -> new Thread(task, "push"),
            (task, pool) -> log.warn("Alerts are queueing for too long, so one was left out"));

    // What the alert was about. Like the rate limits, this is right for one backend instance.
    private volatile OrderAlert latest;
    private volatile Instant latestAt = Instant.EPOCH;
    private final Map<Source, Instant> problems = new ConcurrentHashMap<>();

    PushService(JdbcClient jdbc, PushKeys keys, PushSender sender, Clock clock) {
        this.jdbc = jdbc;
        this.keys = keys;
        this.sender = sender;
        this.clock = clock;
    }

    /**
     * {@code latest} is null when nothing happened since the server started, or when only {@code problem} is news:
     * where something just went wrong, for owners.
     */
    public record News(OrderAlert latest, int waiting, Source problem) {
    }

    public News news(RoleName role) {
        Instant recently = clock.instant().minus(NEWS);
        Source problem = role != RoleName.ADMIN ? null : problems.entrySet().stream()
                .filter(entry -> entry.getValue().isAfter(recently)).max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey).orElse(null);
        return new News(problem != null && latestAt.isBefore(recently) ? null : latest, jdbc.sql("SELECT COUNT(*) FROM orders WHERE status = 'PLACED'")
                .query(Integer.class).single(), problem);
    }

    /** What browsers need to subscribe, or null when alerts are off. */
    public String publicKey() {
        return keys.publicKey();
    }

    /** A device belongs to whoever logged in on it last. Repeating this changes nothing. */
    public void subscribe(Long userId, String endpoint) {
        if (!keys.isOn()) {
            throw new ApiException(HttpStatus.CONFLICT, "PUSH_OFF", "Alerts are not set up on the server yet.");
        }
        if (!PushSender.isPushService(endpoint)) {
            throw ApiException.validation(Map.of("endpoint", "This browser's alerts are not supported."));
        }
        jdbc.sql("INSERT INTO push_subscriptions (user_id, endpoint) VALUES (:user, :endpoint) "
                        + "ON DUPLICATE KEY UPDATE user_id = :user")
                .param("user", userId).param("endpoint", endpoint).update();
    }

    /** After the commit, and on a thread of its own: customers never wait for a push service. */
    @TransactionalEventListener
    void onAlert(OrderAlert alert) {
        latest = alert;
        latestAt = clock.instant();
        wake(HEAR_ORDERS);
    }

    @EventListener
    void onProblem(ProblemAlert alert) {
        Instant now = clock.instant();
        Instant before = problems.get(alert.source());
        if (before == null || before.isBefore(now.minus(PROBLEMS_QUIET))) {
            problems.put(alert.source(), now);
            wake(HEAR_PROBLEMS);
        }
    }

    private void wake(List<String> roles) {
        if (keys.isOn()) {
            worker.execute(() -> wakeDevicesOf(roles));
        }
    }

    private void wakeDevicesOf(List<String> roles) {
        try {
            jdbc.sql("SELECT p.endpoint FROM push_subscriptions p JOIN users u ON u.id = p.user_id "
                            + "JOIN roles r ON r.id = u.role_id "
                            + "WHERE u.enabled AND u.deleted_at IS NULL AND r.name IN (:roles) ORDER BY p.id").param("roles", roles)
                    .query(String.class).list().stream().filter(endpoint -> !sender.wake(endpoint))
                    .forEach(endpoint -> jdbc.sql("DELETE FROM push_subscriptions WHERE endpoint = :endpoint")
                            .param("endpoint", endpoint).update());
        } catch (RuntimeException e) {
            log.warn("Alerts could not be sent: {}", e.getClass().getSimpleName());
        }
    }

    @PreDestroy
    void stop() {
        worker.shutdown();
    }
}
