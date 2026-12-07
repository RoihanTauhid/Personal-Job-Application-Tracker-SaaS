DROP INDEX IF EXISTS idx_email_verification_otps_user_created;
DROP TABLE IF EXISTS email_verification_otps;

ALTER TABLE users
    DROP COLUMN IF EXISTS email_verified_at,
    DROP COLUMN IF EXISTS email_verified;
