CREATE TYPE organization_status AS ENUM ('active', 'suspended');

CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    status organization_status NOT NULL DEFAULT 'active',
    plan TEXT NOT NULL DEFAULT 'free',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO organizations (name, slug) VALUES ('Default', 'default');

ALTER TABLE branches
    ADD COLUMN organization_id UUID REFERENCES organizations (id);

UPDATE branches
SET organization_id = (SELECT id FROM organizations WHERE slug = 'default');

ALTER TABLE branches
    ALTER COLUMN organization_id SET NOT NULL;

ALTER TABLE branches DROP CONSTRAINT IF EXISTS branches_name_key;
CREATE UNIQUE INDEX idx_branches_org_name ON branches (organization_id, name);

ALTER TABLE users
    ADD COLUMN organization_id UUID REFERENCES organizations (id);

UPDATE users u
SET organization_id = b.organization_id
FROM branches b
WHERE b.id = u.branch_id;

ALTER TABLE users
    ALTER COLUMN organization_id SET NOT NULL;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;
CREATE UNIQUE INDEX idx_users_org_email ON users (organization_id, LOWER(email));

ALTER TABLE sessions
    ADD COLUMN organization_id UUID REFERENCES organizations (id);

UPDATE sessions s
SET organization_id = u.organization_id
FROM users u
WHERE u.id = s.user_id;

ALTER TABLE sessions
    ALTER COLUMN organization_id SET NOT NULL;

ALTER TABLE product_variants
    ADD COLUMN organization_id UUID REFERENCES organizations (id);

UPDATE product_variants
SET organization_id = (SELECT id FROM organizations WHERE slug = 'default');

ALTER TABLE product_variants
    ALTER COLUMN organization_id SET NOT NULL;

ALTER TABLE voucher_activation_profiles
    ADD COLUMN organization_id UUID REFERENCES organizations (id);

UPDATE voucher_activation_profiles p
SET organization_id = v.organization_id
FROM product_variants v
WHERE v.id = p.blank_variant_id;

ALTER TABLE voucher_activation_profiles
    ALTER COLUMN organization_id SET NOT NULL;

ALTER TABLE fee_recommendations
    ADD COLUMN organization_id UUID REFERENCES organizations (id);

UPDATE fee_recommendations
SET organization_id = (SELECT id FROM organizations WHERE slug = 'default');

ALTER TABLE fee_recommendations
    ALTER COLUMN organization_id SET NOT NULL;

CREATE TABLE tenant_settings (
    organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (organization_id, key)
);

INSERT INTO tenant_settings (organization_id, key, value)
SELECT o.id, 'email_otp_required', 'false'
FROM organizations o
WHERE o.slug = 'default';

INSERT INTO tenant_settings (organization_id, key, value)
SELECT o.id, 'report_timezone', COALESCE(
    (SELECT value FROM app_settings WHERE key = 'report_timezone'),
    'Asia/Jakarta'
)
FROM organizations o
WHERE o.slug = 'default';

CREATE TABLE organization_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'operator',
    token_hash TEXT NOT NULL UNIQUE,
    branch_ids UUID[] NOT NULL DEFAULT '{}',
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    invited_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_org_invitations_org_email ON organization_invitations (organization_id, LOWER(email));