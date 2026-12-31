-- The second step of an admin's login. A row without enabled_at is waiting for its first code.
CREATE TABLE two_step (
    user_id    BIGINT        NOT NULL,
    secret     VARBINARY(80) NOT NULL, -- encrypted
    last_step  BIGINT        NOT NULL DEFAULT 0, -- of the last code that was used, as each works once
    enabled_at DATETIME(6)   NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_two_step_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- For when the phone is lost. Each works once.
CREATE TABLE recovery_codes (
    user_id   BIGINT   NOT NULL,
    code_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (user_id, code_hash),
    CONSTRAINT fk_recovery_codes_user FOREIGN KEY (user_id) REFERENCES users (id)
);
