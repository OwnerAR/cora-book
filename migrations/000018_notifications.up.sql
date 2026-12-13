ALTER TABLE transactions
    ADD COLUMN created_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL;

CREATE INDEX idx_transactions_created_by_user
    ON transactions (created_by_user_id)
    WHERE created_by_user_id IS NOT NULL;

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (
        event_type IN ('multiple_sessions', 'transaction_voided', 'transaction_refunded')
    ),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    transaction_id UUID REFERENCES transactions (id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_at TIMESTAMPTZ
);

CREATE INDEX idx_notifications_user_created
    ON notifications (user_id, created_at DESC);

CREATE INDEX idx_notifications_user_unread
    ON notifications (user_id, created_at DESC)
    WHERE read_at IS NULL;
