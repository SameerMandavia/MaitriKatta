-- One-time codes sent by text message. A new code replaces the last one for the same purpose.
CREATE TABLE phone_codes (
    phone      VARCHAR(20) NOT NULL,
    purpose    VARCHAR(20) NOT NULL,
    code_hash  CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    attempts   INT         NOT NULL DEFAULT 0,
    expires_at DATETIME(6) NOT NULL,
    PRIMARY KEY (phone, purpose)
);
