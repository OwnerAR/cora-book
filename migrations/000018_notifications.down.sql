DROP TABLE IF EXISTS notifications;

DROP INDEX IF EXISTS idx_transactions_created_by_user;

ALTER TABLE transactions
    DROP COLUMN IF EXISTS created_by_user_id;
