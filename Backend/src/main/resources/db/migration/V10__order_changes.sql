-- What staff can put right on an order after it was placed.
ALTER TABLE orders
    ADD COLUMN money_off_paise  BIGINT       NOT NULL DEFAULT 0 AFTER discount_paise, -- given by staff, on top of a promo code
    ADD COLUMN money_off_reason VARCHAR(300) NULL AFTER money_off_paise,
    ADD COLUMN change_reason    VARCHAR(300) NULL,                                    -- why staff last changed the dishes
    ADD COLUMN changed_at       DATETIME(6)  NULL,
    ADD CONSTRAINT ck_orders_money_off CHECK (money_off_paise >= 0);

-- Only staff see these.
CREATE TABLE order_notes (
    id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id   BIGINT       NOT NULL,
    author_id  BIGINT       NOT NULL,
    body       VARCHAR(500) NOT NULL,
    created_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_order_notes_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_order_notes_author FOREIGN KEY (author_id) REFERENCES users (id)
);
