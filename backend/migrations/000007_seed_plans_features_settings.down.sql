DELETE FROM system_settings WHERE key IN ('app_name', 'support_email', 'privacy_info', 'terms_info', 'maintenance_mode', 'system_notifications_enabled');
DELETE FROM plan_features;
DELETE FROM feature_definitions WHERE code IN ('dashboard', 'applications', 'cvs', 'trash', 'ai_smart_import', 'interview_calendar', 'reminders', 'export');
DELETE FROM plans WHERE code IN ('free', 'pro');
