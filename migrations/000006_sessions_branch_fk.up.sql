ALTER TABLE sessions DROP CONSTRAINT IF EXISTS sessions_active_branch_id_fkey;

ALTER TABLE sessions
    ADD CONSTRAINT sessions_active_branch_id_fkey
    FOREIGN KEY (active_branch_id) REFERENCES branches (id) ON DELETE SET NULL;