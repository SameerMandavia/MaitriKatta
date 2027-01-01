-- Why staff blocked a customer. Only staff see it.
ALTER TABLE users ADD COLUMN blocked_reason VARCHAR(300) NULL AFTER enabled;

-- Orders that staff take by phone. The caller may have no account.
ALTER TABLE orders
    MODIFY COLUMN user_id BIGINT NULL,
    ADD COLUMN taken_by BIGINT NULL AFTER user_id,
    ADD CONSTRAINT fk_orders_taken_by FOREIGN KEY (taken_by) REFERENCES users (id),
    ADD CONSTRAINT uk_orders_taken_idempotency UNIQUE (taken_by, idempotency_key),
    ADD CONSTRAINT ck_orders_placed_by CHECK (user_id IS NOT NULL OR taken_by IS NOT NULL),
    ADD INDEX ix_orders_phone (customer_phone);
