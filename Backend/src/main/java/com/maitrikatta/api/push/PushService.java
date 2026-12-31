package com.maitrikatta.api.push;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.orders.OrderAlert;
import jakarta.annotation.PreDestroy;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;

/** Alerts the phones and computers of staff, also while the dashboard is closed. Off until there are keys for it. */
@Service
public class PushService {

    private static final Logger log = LoggerFactory.getLogger(PushService.class);

    private final JdbcClient jdbc;
    private final PushKeys keys;
    private final PushSender sender;
    private final ThreadPoolExecutor worker = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(100), task -> new Thread(task, "push"),
            (task, pool) -> log.warn("Alerts are queueing for too long, so one was left out"));

    // What the alert was about. Like the rate limits, this is right for one backend instance.
    private volatile OrderAlert latest;

    PushService(JdbcClient jdbc, PushKeys keys, PushSender sender) {
        this.jdbc = jdbc;
        this.keys = keys;
        this.sender = sender;
    }

    /** {@code latest} is null when nothing happened since the server started. */
    public record News(OrderAlert latest, int waiting) {
    }

    public News news() {
        return new News(latest, jdbc.sql("SELECT COUNT(*) FROM orders WHERE status = 'PLACED'")
                .query(Integer.class).single());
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
        if (keys.isOn()) {
            worker.execute(this::wakeEverybody);
        }
    }

    private void wakeEverybody() {
        try {
            jdbc.sql("SELECT p.endpoint FROM push_subscriptions p JOIN users u ON u.id = p.user_id "
                            + "WHERE u.enabled AND u.deleted_at IS NULL ORDER BY p.id")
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
