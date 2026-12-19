ALTER TABLE organizations
    DROP COLUMN IF EXISTS description,
    DROP COLUMN IF EXISTS business_type,
    DROP COLUMN IF EXISTS contact_phone,
    DROP COLUMN IF EXISTS contact_email,
    DROP COLUMN IF EXISTS address,
    DROP COLUMN IF EXISTS owner_name;

ALTER TABLE sessions DROP COLUMN IF EXISTS last_seen_at;