DROP INDEX IF EXISTS idx_transactions_branch_created;
ALTER TABLE transactions DROP COLUMN IF EXISTS branch_id;

DROP INDEX IF EXISTS idx_balance_sources_branch;
DROP INDEX IF EXISTS idx_balance_sources_branch_name;
ALTER TABLE balance_sources DROP COLUMN IF EXISTS branch_id;

ALTER TABLE sessions DROP COLUMN IF EXISTS active_branch_id;

DROP TABLE IF EXISTS user_branches;