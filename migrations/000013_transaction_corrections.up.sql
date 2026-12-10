CREATE TYPE transaction_status AS ENUM ('active', 'voided');

ALTER TABLE transactions
    ADD COLUMN status transaction_status NOT NULL DEFAULT 'active',
    ADD COLUMN voided_at TIMESTAMPTZ,
    ADD COLUMN voided_by_user_id UUID REFERENCES users (id),
    ADD COLUMN void_reason TEXT,
    ADD COLUMN corrects_transaction_id UUID REFERENCES transactions (id),
    ADD COLUMN correction_group_id UUID NOT NULL DEFAULT gen_random_uuid();

CREATE INDEX idx_transactions_branch_status_created ON transactions (branch_id, status, created_at DESC);
CREATE INDEX idx_transactions_corrects ON transactions (corrects_transaction_id)
    WHERE corrects_transaction_id IS NOT NULL;

ALTER TABLE voucher_sales
    ADD COLUMN voided_at TIMESTAMPTZ;

ALTER TYPE consignment_status ADD VALUE IF NOT EXISTS 'voided';