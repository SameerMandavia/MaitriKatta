package com.maitrikatta.api.backups;

import com.maitrikatta.api.common.DatabaseTime;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Tells about the daily copies. They hold personal details, so they can only be fetched on the server itself. */
@RestController
@Tag(name = "Admin: backups")
public class AdminBackupController {

    record Backup(LocalDate day, Instant finishedAt, long sizeBytes) {
    }

    private final JdbcClient jdbc;

    AdminBackupController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** The newest first. */
    @GetMapping("/api/admin/backups")
    List<Backup> list() {
        return jdbc.sql("SELECT day, finished_at, size_bytes FROM backups ORDER BY day DESC LIMIT 31")
                .query((row, index) -> new Backup(row.getObject("day", LocalDate.class),
                        DatabaseTime.read(row, "finished_at"), row.getLong("size_bytes"))).list();
    }
}
