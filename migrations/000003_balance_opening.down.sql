ALTER TABLE balance_sources
    DROP COLUMN IF EXISTS opening_balance_updated_at,
    DROP COLUMN IF EXISTS opening_balance;