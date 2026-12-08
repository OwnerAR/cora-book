DROP TABLE IF EXISTS login_otps;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS branches;
DROP TYPE IF EXISTS user_role;
DELETE FROM app_settings WHERE key IN (
    'email_otp_required',
    'smtp_host', 'smtp_port', 'smtp_username', 'smtp_password_enc',
    'smtp_from_email', 'smtp_from_name', 'smtp_use_tls'
);