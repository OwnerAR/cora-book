DROP TABLE IF EXISTS organization_invitations;
DROP TABLE IF EXISTS tenant_settings;

ALTER TABLE fee_recommendations DROP COLUMN IF EXISTS organization_id;
ALTER TABLE voucher_activation_profiles DROP COLUMN IF EXISTS organization_id;
ALTER TABLE product_variants DROP COLUMN IF EXISTS organization_id;

ALTER TABLE sessions DROP COLUMN IF EXISTS organization_id;

DROP INDEX IF EXISTS idx_users_org_email;
ALTER TABLE users DROP COLUMN IF EXISTS organization_id;
CREATE UNIQUE INDEX users_email_key ON users (LOWER(email));

DROP INDEX IF EXISTS idx_branches_org_name;
ALTER TABLE branches DROP COLUMN IF EXISTS organization_id;
CREATE UNIQUE INDEX branches_name_key ON branches (name);

DROP TABLE IF EXISTS organizations;
DROP TYPE IF EXISTS organization_status;