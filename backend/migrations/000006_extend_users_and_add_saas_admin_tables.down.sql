DROP TABLE IF EXISTS admin_activity_logs;
DROP TABLE IF EXISTS system_settings;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS plan_features;
DROP TABLE IF EXISTS feature_definitions;
DROP TABLE IF EXISTS plans;

ALTER TABLE users
    DROP COLUMN IF EXISTS suspended_reason,
    DROP COLUMN IF EXISTS account_status,
    DROP COLUMN IF EXISTS role;
