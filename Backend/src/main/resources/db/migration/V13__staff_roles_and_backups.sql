-- ADMIN is the owner. The others can do less, see SecurityConfig.
INSERT INTO roles (name) VALUES ('MANAGER'), ('KITCHEN'), ('DELIVERY');

-- Written by deploy/backup.sh after each copy, so that the dashboard can tell when the last one was made.
CREATE TABLE backups (
    day         DATE        NOT NULL PRIMARY KEY,
    finished_at DATETIME(6) NOT NULL,
    size_bytes  BIGINT      NOT NULL
);
