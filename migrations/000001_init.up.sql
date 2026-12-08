CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE channel_kind AS ENUM ('ppob', 'bank', 'cash', 'agent');

CREATE TABLE balance_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    kind channel_kind NOT NULL,
    provider TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TYPE transaction_direction AS ENUM ('in', 'out');

CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    balance_source_id UUID NOT NULL REFERENCES balance_sources (id) ON DELETE RESTRICT,
    direction transaction_direction NOT NULL,
    product_type TEXT NOT NULL,
    amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
    fee NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
    external_ref TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_transactions_source_created ON transactions (balance_source_id, created_at DESC);
CREATE INDEX idx_transactions_created ON transactions (created_at DESC);

INSERT INTO balance_sources (name, kind, provider) VALUES
    ('Kas laci', 'cash', NULL),
    ('Saldo PPOB (Payzone)', 'ppob', 'payzone'),
    ('Rekening / m-banking', 'bank', NULL),
    ('Lakupandai / agen', 'agent', 'lakupandai');