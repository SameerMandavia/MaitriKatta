-- Things that went wrong on the server or in somebody's browser. The same problem is counted, not repeated.
CREATE TABLE problems (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    source      VARCHAR(10)   NOT NULL,
    summary     VARCHAR(300)  NOT NULL,
    place       VARCHAR(200)  NOT NULL,
    details     VARCHAR(2000) NOT NULL,
    times       INT           NOT NULL DEFAULT 1,
    first_seen  DATETIME(6)   NOT NULL,
    last_seen   DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_problems_fingerprint (fingerprint),
    KEY ix_problems_last_seen (last_seen)
);
