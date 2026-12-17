DELETE FROM users WHERE organization_id IN (SELECT id FROM organizations WHERE slug = 'qora-platform');
DELETE FROM branches WHERE organization_id IN (SELECT id FROM organizations WHERE slug = 'qora-platform');
DELETE FROM organizations WHERE slug = 'qora-platform';

ALTER TABLE organizations
    DROP COLUMN IF EXISTS billing_status,
    DROP COLUMN IF EXISTS plan_expires_at,
    DROP COLUMN IF EXISTS plan_id;

DROP TABLE IF EXISTS billing_invoices;
DROP TABLE IF EXISTS billing_plans;

DELETE FROM app_settings WHERE key IN ('billing_grace_days', 'public_registration_enabled', 'midtrans_is_production');

DROP TYPE IF EXISTS billing_status;

-- user_role super_admin cannot be removed easily from enum in Postgres