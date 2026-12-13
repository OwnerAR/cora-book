DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    FOR constraint_name IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'notifications'
          AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) LIKE '%event_type%'
    LOOP
        EXECUTE format('ALTER TABLE notifications DROP CONSTRAINT %I', constraint_name);
    END LOOP;
END $$;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_event_type_check CHECK (
        event_type IN (
            'multiple_sessions',
            'transaction_voided',
            'transaction_refunded',
            'transaction_void_requested',
            'transaction_refund_requested'
        )
    );
