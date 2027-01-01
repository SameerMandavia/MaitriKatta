package com.maitrikatta.api.problems;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.DatabaseTime;
import com.maitrikatta.api.common.PageResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** Remembers what went wrong, so that the dashboard can tell. Each kind of problem is one row with a count. */
@Service
public class ProblemLog {

    private static final Logger log = LoggerFactory.getLogger(ProblemLog.class);
    private static final Duration KEPT = Duration.ofDays(30);
    /** Anybody can report a problem of the website, so they must not be able to fill the database. */
    private static final int MOST_KINDS = 200;
    private static final int LINES = 12;
    /** Anybody can send one from a browser. What really is broken happens again. */
    private static final int ALERT_AT = 3;

    private final JdbcClient jdbc;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    ProblemLog(JdbcClient jdbc, ApplicationEventPublisher events, Clock clock) {
        this.jdbc = jdbc;
        this.events = events;
        this.clock = clock;
    }

    public enum Source {
        SERVER, WEBSITE
    }

    public record Problem(Long id, Source source, String summary, String place, String details, int times,
                          Instant firstSeen, Instant lastSeen) {
    }

    /** Only the types and the places in the code. The messages of exceptions can contain personal details. */
    public void server(Throwable error, String method, String path) {
        Throwable cause = error;
        while (cause.getCause() != null && cause.getCause() != cause) {
            cause = cause.getCause();
        }
        String summary = error.getClass().getSimpleName()
                + (cause == error ? "" : ", caused by " + cause.getClass().getSimpleName());
        String details = Arrays.stream(cause.getStackTrace()).limit(LINES).map(StackTraceElement::toString)
                .collect(Collectors.joining("\n"));
        String ours = Arrays.stream(error.getStackTrace()).filter(line -> line.getClassName().startsWith("com.maitrikatta"))
                .map(StackTraceElement::toString).findFirst().orElse("");
        save(Source.SERVER, summary, method + " " + withoutIds(path), ours.isEmpty() ? details : ours + "\n\n" + details, summary + ours);
    }

    public void website(ProblemReport report) {
        String summary = clean(report.message());
        String place = withoutIds(report.path());
        String details = clean(report.stack() == null ? "" : report.stack()) + "\n" + clean(report.browser() == null ? "" : report.browser());
        save(Source.WEBSITE, summary, place, details.strip(), summary + place);
    }

    /** Never fails: a problem with problems must not hide the first one. */
    private void save(Source source, String summary, String place, String details, String sameWhen) {
        try {
            LocalDateTime now = LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
            jdbc.sql("DELETE FROM problems WHERE last_seen < :old").param("old", now.minus(KEPT)).update();
            String fingerprint = sha256(source + sameWhen);
            int known = jdbc.sql("UPDATE problems SET times = times + 1, last_seen = :now WHERE fingerprint = :fingerprint")
                    .param("now", now).param("fingerprint", fingerprint).update();
            if (known > 0) {
                if (source == Source.WEBSITE && jdbc.sql("SELECT times FROM problems WHERE fingerprint = :fingerprint")
                        .param("fingerprint", fingerprint).query(Integer.class).single() == ALERT_AT) {
                    events.publishEvent(new ProblemAlert(source));
                }
                return;
            }
            // Made-up ones happen once, so they go first, and what customers really run into stays
            if (jdbc.sql("SELECT COUNT(*) FROM problems WHERE source = :source")
                    .param("source", source.name()).query(Integer.class).single() >= MOST_KINDS) {
                jdbc.sql("DELETE FROM problems WHERE source = :source ORDER BY times, last_seen, id LIMIT 1")
                        .param("source", source.name()).update();
            }
            jdbc.sql("""
                            INSERT INTO problems (fingerprint, source, summary, place, details, first_seen, last_seen)
                            VALUES (:fingerprint, :source, :summary, :place, :details, :now, :now)
                            ON DUPLICATE KEY UPDATE times = times + 1, last_seen = :now
                            """)
                    .param("fingerprint", fingerprint).param("source", source.name()).param("summary", cut(summary, 300))
                    .param("place", cut(place, 200)).param("details", cut(details, 2000)).param("now", now).update();
            if (source == Source.SERVER) {
                events.publishEvent(new ProblemAlert(source));
            }
        } catch (RuntimeException e) {
            log.warn("A problem could not be remembered: {}", e.getClass().getSimpleName());
        }
    }

    PageResponse<Problem> list(Pageable pageable) {
        var page = jdbc.sql("SELECT * FROM problems ORDER BY last_seen DESC, id DESC LIMIT :size OFFSET :offset")
                .param("size", pageable.getPageSize()).param("offset", pageable.getOffset()).query(ProblemLog::read).list();
        long total = jdbc.sql("SELECT COUNT(*) FROM problems").query(Long.class).single();
        return PageResponse.of(new PageImpl<>(page, pageable, total), problem -> problem);
    }

    /** It comes back by itself when it happens again. */
    void solve(Long id) {
        if (jdbc.sql("DELETE FROM problems WHERE id = :id").param("id", id).update() == 0) {
            throw ApiException.notFound("This problem is not in the list any more.");
        }
    }

    private static Problem read(ResultSet row, int index) throws SQLException {
        return new Problem(row.getLong("id"), Source.valueOf(row.getString("source")), row.getString("summary"),
                row.getString("place"), row.getString("details"), row.getInt("times"),
                DatabaseTime.read(row, "first_seen"), DatabaseTime.read(row, "last_seen"));
    }

    /** Hides what may be somebody's phone number or email address. */
    static String clean(String text) {
        return text.replaceAll("[\\w.+-]+@[\\w-]+\\.[\\w.-]+", "[email]").replaceAll("\\+?\\d[\\d\\s-]{6,}\\d", "[number]").strip();
    }

    /** "/api/orders/MK-261231-AB12C" becomes "/api/orders/…", without which every order would be a problem of its own. */
    static String withoutIds(String path) {
        return clean(path.replaceAll("[?#].*", "").replaceAll("/[^/]*\\d[^/]*", "/…"));
    }

    private static String cut(String text, int length) {
        return text.length() <= length ? text : text.substring(0, length);
    }

    private static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
