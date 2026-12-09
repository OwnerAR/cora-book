CREATE TABLE user_branches (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches (id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, branch_id)
);

INSERT INTO user_branches (user_id, branch_id)
SELECT id, branch_id FROM users;

ALTER TABLE sessions
    ADD COLUMN active_branch_id UUID REFERENCES branches (id);

UPDATE sessions s
SET active_branch_id = u.branch_id
FROM users u
WHERE u.id = s.user_id;

ALTER TABLE balance_sources
    ADD COLUMN branch_id UUID REFERENCES branches (id);

UPDATE balance_sources
SET branch_id = (SELECT id FROM branches ORDER BY created_at LIMIT 1);

ALTER TABLE balance_sources
    ALTER COLUMN branch_id SET NOT NULL;

CREATE UNIQUE INDEX idx_balance_sources_branch_name ON balance_sources (branch_id, name);
CREATE INDEX idx_balance_sources_branch ON balance_sources (branch_id);

ALTER TABLE transactions
    ADD COLUMN branch_id UUID REFERENCES branches (id);

UPDATE transactions
SET branch_id = (SELECT id FROM branches ORDER BY created_at LIMIT 1);

ALTER TABLE transactions
    ALTER COLUMN branch_id SET NOT NULL;

CREATE INDEX idx_transactions_branch_created ON transactions (branch_id, created_at DESC);