-- Alerts use the browsers' own push services instead of Firebase, so a device is known by the address of its
-- subscription. Nothing has written to this table before.
ALTER TABLE push_subscriptions
    CHANGE COLUMN fcm_token endpoint VARCHAR(700) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    DROP COLUMN device_label,
    DROP COLUMN last_seen_at;
