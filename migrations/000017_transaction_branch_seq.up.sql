ALTER TABLE transactions
    ADD COLUMN txn_seq BIGINT;

WITH numbered AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY branch_id
            ORDER BY created_at, id
        ) AS n
    FROM transactions
)
UPDATE transactions t
SET txn_seq = numbered.n
FROM numbered
WHERE t.id = numbered.id;

ALTER TABLE transactions
    ALTER COLUMN txn_seq SET NOT NULL;

CREATE UNIQUE INDEX idx_transactions_branch_txn_seq ON transactions (branch_id, txn_seq);

CREATE TABLE branch_transaction_counters (
    branch_id UUID PRIMARY KEY REFERENCES branches (id) ON DELETE CASCADE,
    next_seq BIGINT NOT NULL DEFAULT 0
);

INSERT INTO branch_transaction_counters (branch_id, next_seq)
SELECT branch_id, COALESCE(MAX(txn_seq), 0)
FROM transactions
GROUP BY branch_id;