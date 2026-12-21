-- Pengaturan aktif/nonaktif komentar per template (default aktif) dan tabel komentar & balasan provider.
ALTER TABLE templates
    ADD COLUMN comments_enabled BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE template_comments (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID        NOT NULL REFERENCES templates (id) ON DELETE CASCADE,
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- NULL = komentar utama client; terisi = balasan provider terhadap komentar utama tersebut.
    parent_id   UUID        REFERENCES template_comments (id) ON DELETE CASCADE,
    author_role VARCHAR(20) NOT NULL,
    body        TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_template_comments_author_role CHECK (author_role IN ('client', 'provider')),
    CONSTRAINT chk_template_comments_body_not_blank CHECK (btrim(body) <> ''),
    CONSTRAINT chk_template_comments_reply_role CHECK (parent_id IS NULL OR author_role = 'provider')
);

-- Daftar komentar utama per template diurutkan terbaru lebih dulu.
CREATE INDEX ix_template_comments_template_created
    ON template_comments (template_id, created_at DESC);

-- Pengambilan balasan provider untuk komentar utama tertentu.
CREATE INDEX ix_template_comments_parent_created
    ON template_comments (parent_id, created_at ASC)
    WHERE parent_id IS NOT NULL;
