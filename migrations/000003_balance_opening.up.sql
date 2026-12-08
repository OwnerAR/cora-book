ALTER TABLE balance_sources
    ADD COLUMN opening_balance NUMERIC(18, 2) NOT NULL DEFAULT 0,
    ADD COLUMN opening_balance_updated_at TIMESTAMPTZ;