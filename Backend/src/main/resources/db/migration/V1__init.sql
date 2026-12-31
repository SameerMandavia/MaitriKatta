-- Conventions
--   * Money is integer paise (BIGINT).
--   * Timestamps are UTC DATETIME(6). The app converts to Asia/Kolkata for display.
--   * Users and dishes are soft-deleted, so orders, stock movements and audit rows stay valid.

CREATE TABLE roles (
    id   BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(20) NOT NULL,
    CONSTRAINT uk_roles_name UNIQUE (name)
);

INSERT INTO roles (name) VALUES ('CUSTOMER'), ('ADMIN');

-- Customers log in with phone, admins with email. Both are cleared on account deletion.
CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    role_id       BIGINT       NOT NULL,
    name          VARCHAR(100) NOT NULL,
    phone         VARCHAR(20)  NULL,
    email         VARCHAR(190) NULL,
    password_hash VARCHAR(100) NOT NULL,
    enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    token_version INT          NOT NULL DEFAULT 0,   -- raising it invalidates every issued JWT
    consent_at    DATETIME(6)  NULL,                 -- when the user agreed to terms and data use
    deleted_at    DATETIME(6)  NULL,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_users_phone UNIQUE (phone),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id),
    CONSTRAINT ck_users_login CHECK (deleted_at IS NOT NULL OR phone IS NOT NULL OR email IS NOT NULL)
);

CREATE TABLE addresses (
    id         BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT        NOT NULL,
    label      VARCHAR(50)   NULL,
    line1      VARCHAR(200)  NOT NULL,
    line2      VARCHAR(200)  NULL,
    landmark   VARCHAR(120)  NULL,
    city       VARCHAR(80)   NOT NULL,
    pincode    CHAR(6)       NOT NULL,
    latitude   DECIMAL(9, 6) NULL,
    longitude  DECIMAL(9, 6) NULL,
    is_default BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- ---------------------------------------------------------------- Menu and stock

CREATE TABLE categories (
    id            BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(80) NOT NULL,
    slug          VARCHAR(80) NOT NULL,
    display_order INT         NOT NULL DEFAULT 0,
    active        BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_categories_name UNIQUE (name),
    CONSTRAINT uk_categories_slug UNIQUE (slug)
);

CREATE TABLE dishes (
    id                  BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id         BIGINT       NOT NULL,
    name                VARCHAR(120) NOT NULL,
    description         VARCHAR(500) NOT NULL DEFAULT '',
    price_paise         BIGINT       NOT NULL,
    veg                 BOOLEAN      NOT NULL,
    image_url           VARCHAR(300) NULL,
    stock_quantity      INT          NOT NULL DEFAULT 0,
    low_stock_threshold INT          NOT NULL DEFAULT 5,
    popular             BOOLEAN      NOT NULL DEFAULT FALSE,
    active              BOOLEAN      NOT NULL DEFAULT TRUE,
    deleted_at          DATETIME(6)  NULL,
    version             BIGINT       NOT NULL DEFAULT 0,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_dishes_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT ck_dishes_price CHECK (price_paise > 0),
    CONSTRAINT ck_dishes_stock CHECK (stock_quantity >= 0),
    CONSTRAINT ck_dishes_threshold CHECK (low_stock_threshold >= 0),
    INDEX ix_dishes_name (name)
);

-- ---------------------------------------------------------------- Promo codes and orders

CREATE TABLE promo_codes (
    id              BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(40)   NOT NULL,
    discount_type   VARCHAR(10)   NOT NULL,          -- PERCENT or FLAT
    percent_off     DECIMAL(5, 2) NULL,
    flat_off_paise  BIGINT        NULL,
    min_order_paise BIGINT        NOT NULL DEFAULT 0,
    usage_limit     INT           NULL,              -- NULL = unlimited
    used_count      INT           NOT NULL DEFAULT 0,
    expires_at      DATETIME(6)   NULL,
    active          BOOLEAN       NOT NULL DEFAULT TRUE,
    version         BIGINT        NOT NULL DEFAULT 0,
    created_at      DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_promo_codes_code UNIQUE (code),
    CONSTRAINT ck_promo_codes_discount CHECK (
        (discount_type = 'PERCENT' AND percent_off IS NOT NULL AND percent_off > 0
            AND percent_off <= 100 AND flat_off_paise IS NULL)
        OR (discount_type = 'FLAT' AND flat_off_paise IS NOT NULL AND flat_off_paise > 0
            AND percent_off IS NULL)),
    CONSTRAINT ck_promo_codes_usage CHECK (used_count >= 0 AND (usage_limit IS NULL OR used_count <= usage_limit))
);

-- Everything shown on an order is a snapshot taken when it was placed.
CREATE TABLE orders (
    id                       BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_number             VARCHAR(30)   NOT NULL,
    user_id                  BIGINT        NOT NULL,
    idempotency_key          VARCHAR(64)   NOT NULL,
    status                   VARCHAR(20)   NOT NULL,  -- PLACED, PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED
    customer_name            VARCHAR(100)  NOT NULL,
    customer_phone           VARCHAR(20)   NOT NULL,
    delivery_address         VARCHAR(600)  NOT NULL,
    delivery_latitude        DECIMAL(9, 6) NULL,
    delivery_longitude       DECIMAL(9, 6) NULL,
    distance_km              DECIMAL(6, 2) NOT NULL,
    notes                    VARCHAR(500)  NULL,
    subtotal_paise           BIGINT        NOT NULL,
    discount_paise           BIGINT        NOT NULL DEFAULT 0,
    delivery_fee_paise       BIGINT        NOT NULL DEFAULT 0,
    gst_rate                 DECIMAL(5, 2) NOT NULL DEFAULT 0,
    gst_paise                BIGINT        NOT NULL DEFAULT 0,
    total_paise              BIGINT        NOT NULL,
    promo_code               VARCHAR(40)   NULL,
    estimated_minutes        INT           NOT NULL,
    scheduled_for            DATETIME(6)   NULL,
    placed_at                DATETIME(6)   NOT NULL,
    delivered_at             DATETIME(6)   NULL,
    cancelled_at             DATETIME(6)   NULL,
    cancelled_by             BIGINT        NULL,
    cancel_reason            VARCHAR(500)  NULL,
    cancellation_fee_percent DECIMAL(5, 2) NULL,
    cancellation_fee_paise   BIGINT        NOT NULL DEFAULT 0,
    version                  BIGINT        NOT NULL DEFAULT 0,
    updated_at               DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_orders_number UNIQUE (order_number),
    CONSTRAINT uk_orders_idempotency UNIQUE (user_id, idempotency_key),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_orders_cancelled_by FOREIGN KEY (cancelled_by) REFERENCES users (id),
    CONSTRAINT ck_orders_amounts CHECK (subtotal_paise >= 0 AND discount_paise >= 0 AND delivery_fee_paise >= 0
        AND gst_paise >= 0 AND total_paise >= 0 AND cancellation_fee_paise >= 0),
    INDEX ix_orders_status_placed (status, placed_at),
    INDEX ix_orders_placed (placed_at)
);

CREATE TABLE order_items (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id         BIGINT       NOT NULL,
    dish_id          BIGINT       NOT NULL,
    dish_name        VARCHAR(120) NOT NULL,
    veg              BOOLEAN      NOT NULL,
    unit_price_paise BIGINT       NOT NULL,
    quantity         INT          NOT NULL,
    line_total_paise BIGINT       NOT NULL,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_order_items_dish FOREIGN KEY (dish_id) REFERENCES dishes (id),
    CONSTRAINT ck_order_items_quantity CHECK (quantity > 0)
);

CREATE TABLE order_status_history (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT       NOT NULL,
    from_status VARCHAR(20)  NULL,
    to_status   VARCHAR(20)  NOT NULL,
    changed_by  BIGINT       NULL,
    note        VARCHAR(500) NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_order_status_history_user FOREIGN KEY (changed_by) REFERENCES users (id)
);

CREATE TABLE stock_movements (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    dish_id         BIGINT       NOT NULL,
    quantity_change INT          NOT NULL,           -- negative when stock leaves
    quantity_after  INT          NOT NULL,
    reason          VARCHAR(30)  NOT NULL,           -- INITIAL, ORDER_PLACED, ORDER_CANCELLED, RESTOCK, ADJUSTMENT
    order_id        BIGINT       NULL,
    changed_by      BIGINT       NULL,
    note            VARCHAR(300) NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_stock_movements_dish FOREIGN KEY (dish_id) REFERENCES dishes (id),
    CONSTRAINT fk_stock_movements_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_stock_movements_user FOREIGN KEY (changed_by) REFERENCES users (id),
    INDEX ix_stock_movements_dish_created (dish_id, created_at)
);

CREATE TABLE payments (
    id                  BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id            BIGINT      NOT NULL,
    type                VARCHAR(20) NOT NULL,        -- FOOD_COD or CANCELLATION_FEE
    method              VARCHAR(20) NOT NULL,        -- CASH or RAZORPAY
    status              VARCHAR(20) NOT NULL,        -- PENDING, COLLECTED or FAILED
    amount_paise        BIGINT      NOT NULL,
    razorpay_order_id   VARCHAR(60) NULL,
    razorpay_payment_id VARCHAR(60) NULL,
    collected_at        DATETIME(6) NULL,
    collected_by        BIGINT      NULL,
    version             BIGINT      NOT NULL DEFAULT 0,
    created_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_payments_razorpay_order UNIQUE (razorpay_order_id),
    CONSTRAINT uk_payments_razorpay_payment UNIQUE (razorpay_payment_id),
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_payments_collected_by FOREIGN KEY (collected_by) REFERENCES users (id),
    CONSTRAINT ck_payments_amount CHECK (amount_paise >= 0),
    INDEX ix_payments_type_status_collected (type, status, collected_at)
);

CREATE TABLE promo_redemptions (
    id             BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    promo_code_id  BIGINT      NOT NULL,
    order_id       BIGINT      NOT NULL,
    user_id        BIGINT      NOT NULL,
    discount_paise BIGINT      NOT NULL,
    created_at     DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_promo_redemptions_order UNIQUE (order_id),
    CONSTRAINT fk_promo_redemptions_code FOREIGN KEY (promo_code_id) REFERENCES promo_codes (id),
    CONSTRAINT fk_promo_redemptions_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_promo_redemptions_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- ---------------------------------------------------------------- Marketing and feedback

CREATE TABLE offers (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title         VARCHAR(120) NOT NULL,
    description   VARCHAR(500) NOT NULL DEFAULT '',
    discount_text VARCHAR(80)  NULL,                 -- for example "20% off"
    price_paise   BIGINT       NULL,                 -- or a fixed offer price
    image_url     VARCHAR(300) NULL,
    starts_at     DATETIME(6)  NOT NULL,
    ends_at       DATETIME(6)  NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT ck_offers_dates CHECK (ends_at > starts_at),
    INDEX ix_offers_active_dates (active, starts_at, ends_at)
);

CREATE TABLE reviews (
    id         BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id   BIGINT        NOT NULL,
    user_id    BIGINT        NOT NULL,
    rating     INT           NOT NULL,
    comment    VARCHAR(1000) NULL,
    status     VARCHAR(20)   NOT NULL DEFAULT 'PENDING',  -- PENDING, APPROVED or HIDDEN
    created_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_reviews_order UNIQUE (order_id),
    CONSTRAINT fk_reviews_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT ck_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    INDEX ix_reviews_status_created (status, created_at)
);

CREATE TABLE testimonials (
    id            BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    review_id     BIGINT        NULL,                -- set when it comes from an approved review
    author_name   VARCHAR(100)  NOT NULL,
    content       VARCHAR(1000) NOT NULL,
    rating        INT           NULL,
    visible       BOOLEAN       NOT NULL DEFAULT FALSE,
    display_order INT           NOT NULL DEFAULT 0,
    created_at    DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_testimonials_review UNIQUE (review_id),
    CONSTRAINT fk_testimonials_review FOREIGN KEY (review_id) REFERENCES reviews (id),
    CONSTRAINT ck_testimonials_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5)
);

CREATE TABLE contact_messages (
    id         BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100)  NOT NULL,
    phone      VARCHAR(20)   NOT NULL,
    message    VARCHAR(2000) NOT NULL,
    handled_at DATETIME(6)   NULL,
    handled_by BIGINT        NULL,
    created_at DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_contact_messages_user FOREIGN KEY (handled_by) REFERENCES users (id),
    INDEX ix_contact_messages_created (created_at)
);

-- ---------------------------------------------------------------- Site configuration and operations

-- One row per setting an admin has changed. Defaults live in SettingKey.java.
CREATE TABLE site_settings (
    setting_key   VARCHAR(60) NOT NULL PRIMARY KEY,
    setting_value TEXT        NOT NULL,
    updated_at    DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
);

CREATE TABLE policy_pages (
    id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug         VARCHAR(60)  NOT NULL,
    title        VARCHAR(150) NOT NULL,
    content      MEDIUMTEXT   NOT NULL,              -- Markdown; raw HTML is never rendered
    needs_review BOOLEAN      NOT NULL DEFAULT TRUE,
    updated_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_policy_pages_slug UNIQUE (slug)
);

CREATE TABLE push_subscriptions (
    id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    fcm_token    VARCHAR(512) NOT NULL,
    device_label VARCHAR(120) NULL,
    created_at   DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    last_seen_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT uk_push_subscriptions_token UNIQUE (fcm_token),
    CONSTRAINT fk_push_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- Append-only: the application never updates or deletes these rows.
CREATE TABLE audit_logs (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_id    BIGINT       NULL,                   -- NULL = the system
    actor_name  VARCHAR(100) NOT NULL,
    action      VARCHAR(50)  NOT NULL,
    entity_type VARCHAR(50)  NOT NULL,
    entity_id   VARCHAR(80)  NOT NULL,
    old_value   MEDIUMTEXT   NULL,
    new_value   MEDIUMTEXT   NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users (id),
    INDEX ix_audit_logs_created (created_at),
    INDEX ix_audit_logs_entity (entity_type, entity_id)
);
