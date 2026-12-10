ALTER TABLE voucher_sales DROP COLUMN IF EXISTS voided_at;

DROP INDEX IF EXISTS idx_transactions_corrects;
DROP INDEX IF EXISTS idx_transactions_branch_status_created;

ALTER TABLE transactions
    DROP COLUMN IF EXISTS correction_group_id,
    DROP COLUMN IF EXISTS corrects_transaction_id,
    DROP COLUMN IF EXISTS void_reason,
    DROP COLUMN IF EXISTS voided_by_user_id,
    DROP COLUMN IF EXISTS voided_at,
    DROP COLUMN IF EXISTS status;

DROP TYPE IF EXISTS transaction_status;