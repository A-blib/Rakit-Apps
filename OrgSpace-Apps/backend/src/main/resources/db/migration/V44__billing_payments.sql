-- Langganan pembuat website & template premium (docs/rancangan/demo-payment-gateway.md). Pembayaran lewat Midtrans
-- Snap; status lunas hanya berubah dari webhook / cek status Midtrans, tidak pernah dari input app.

-- Template premium: harga ditentukan provider (rupiah bulat).
ALTER TABLE templates
    ADD COLUMN is_premium BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN price      INTEGER,
    ADD CONSTRAINT chk_templates_price CHECK ((NOT is_premium AND price IS NULL)
                                          OR (is_premium AND price BETWEEN 1000 AND 10000000));

-- created_with_plan: website dibuat memakai jatah gratis atau saat berlangganan. billing_locked: website dari masa
-- langganan yang dikunci karena langganan habis (situsnya dimatikan, hidup lagi saat langganan diperpanjang).
ALTER TABLE projects
    ADD COLUMN created_with_plan VARCHAR(20) NOT NULL DEFAULT 'free',
    ADD COLUMN billing_locked    BOOLEAN     NOT NULL DEFAULT false,
    ADD CONSTRAINT chk_projects_created_with_plan CHECK (created_with_plan IN ('free', 'subscription'));

-- Satu baris per user. free_used tidak berkurang saat website dihapus, agar jatah gratis tidak bisa diakali.
CREATE TABLE billing_accounts (
    user_id          UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    free_used        INTEGER     NOT NULL DEFAULT 0,
    subscription_end TIMESTAMPTZ,
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Website yang sudah ada sebelum fitur ini dihitung sebagai jatah gratis pemiliknya (tidak ada yang dikunci).
INSERT INTO billing_accounts (user_id, free_used)
SELECT created_by, count(*) FROM projects WHERE created_by IS NOT NULL GROUP BY created_by;

CREATE TABLE payment_orders (
    id                     UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Dikirim ke Midtrans sebagai order_id.
    order_code             VARCHAR(50) NOT NULL UNIQUE,
    user_id                UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type                   VARCHAR(20) NOT NULL,
    template_id            UUID        REFERENCES templates (id) ON DELETE SET NULL,
    amount                 INTEGER     NOT NULL,
    platform_fee           INTEGER     NOT NULL DEFAULT 0,
    status                 VARCHAR(20) NOT NULL DEFAULT 'pending',
    redirect_url           TEXT,
    gateway_transaction_id VARCHAR(100),
    payment_type           VARCHAR(50),
    paid_at                TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_payment_orders_type CHECK (type IN ('subscription', 'template')),
    -- template_id boleh NULL pada order template: template yang sudah dihapus tetap menyisakan riwayat pembayarannya.
    CONSTRAINT chk_payment_orders_status CHECK (status IN ('pending', 'paid', 'expired', 'failed'))
);

CREATE INDEX ix_payment_orders_user_created ON payment_orders (user_id, created_at DESC);
CREATE INDEX ix_payment_orders_template_paid ON payment_orders (template_id) WHERE status = 'paid';

CREATE TABLE template_purchases (
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    template_id UUID        NOT NULL REFERENCES templates (id) ON DELETE CASCADE,
    order_id    UUID        REFERENCES payment_orders (id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, template_id)
);
