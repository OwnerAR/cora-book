CREATE TABLE reconciliation_stated (
    branch_id UUID NOT NULL REFERENCES branches (id) ON DELETE CASCADE,
    balance_source_id UUID NOT NULL REFERENCES balance_sources (id) ON DELETE CASCADE,
    as_of_date DATE NOT NULL,
    stated_balance NUMERIC(18, 2) NOT NULL CHECK (stated_balance >= 0),
    note TEXT NOT NULL DEFAULT '',
    updated_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (branch_id, balance_source_id, as_of_date)
);

CREATE INDEX idx_reconciliation_stated_as_of ON reconciliation_stated (as_of_date);