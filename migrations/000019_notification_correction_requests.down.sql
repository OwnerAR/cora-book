ALTER TABLE notifications
    DROP CONSTRAINT IF EXISTS notifications_event_type_check;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_event_type_check CHECK (
        event_type IN ('multiple_sessions', 'transaction_voided', 'transaction_refunded')
    );
