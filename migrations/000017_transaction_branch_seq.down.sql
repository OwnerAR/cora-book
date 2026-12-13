DROP TABLE IF EXISTS branch_transaction_counters;

DROP INDEX IF EXISTS idx_transactions_branch_txn_seq;

ALTER TABLE transactions
    DROP COLUMN IF EXISTS txn_seq;