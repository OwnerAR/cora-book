ALTER TYPE user_role ADD VALUE 'super_admin';

CREATE TYPE billing_status AS ENUM ('trialing', 'active', 'past_due', 'cancelled');

CREATE TABLE billing_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    price_idr BIGINT NOT NULL DEFAULT 0,
    duration_days INT NOT NULL DEFAULT 30,
    max_branches INT NOT NULL DEFAULT 1,
    max_users INT NOT NULL DEFAULT 3,
    features_json JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO billing_plans (code, name, price_idr, duration_days, max_branches, max_users, sort_order)
VALUES
    ('free', 'Gratis', 0, 0, 1, 3, 0),
    ('starter', 'Starter', 99000, 30, 2, 5, 10),
    ('pro', 'Pro', 199000, 30, 5, 15, 20);

CREATE TABLE billing_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES billing_plans (id),
    amount_idr BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    midtrans_order_id TEXT NOT NULL UNIQUE,
    snap_token TEXT NOT NULL DEFAULT '',
    paid_at TIMESTAMPTZ,
    raw_notification JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_billing_invoices_org ON billing_invoices (organization_id, created_at DESC);

ALTER TABLE organizations
    ADD COLUMN plan_id UUID REFERENCES billing_plans (id),
    ADD COLUMN plan_expires_at TIMESTAMPTZ,
    ADD COLUMN billing_status billing_status NOT NULL DEFAULT 'active';

UPDATE organizations o
SET plan_id = (SELECT id FROM billing_plans WHERE code = 'free')
WHERE plan_id IS NULL;

ALTER TABLE organizations
    ALTER COLUMN plan_id SET NOT NULL;

INSERT INTO organizations (name, slug, plan_id, billing_status)
SELECT 'Qora Platform', 'qora-platform', (SELECT id FROM billing_plans WHERE code = 'free'), 'active'
WHERE NOT EXISTS (SELECT 1 FROM organizations WHERE slug = 'qora-platform');

INSERT INTO branches (name, organization_id)
SELECT 'Platform', o.id
FROM organizations o
WHERE o.slug = 'qora-platform'
  AND NOT EXISTS (
      SELECT 1 FROM branches b WHERE b.organization_id = o.id AND b.name = 'Platform'
  );

INSERT INTO app_settings (key, value) VALUES ('billing_grace_days', '3')
ON CONFLICT (key) DO NOTHING;

INSERT INTO app_settings (key, value) VALUES ('public_registration_enabled', 'false')
ON CONFLICT (key) DO NOTHING;

INSERT INTO app_settings (key, value) VALUES ('midtrans_is_production', 'false')
ON CONFLICT (key) DO NOTHING;