ALTER TABLE transactions ADD COLUMN is_expense BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX idx_transactions_is_expense ON transactions (is_expense);
