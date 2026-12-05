UPDATE system_settings
SET value = 'CareerTrack', updated_at = NOW()
WHERE key IN ('app_name', 'site_name') AND value = 'Jejak Karir';

UPDATE system_settings
SET value = 'support@careertrack.id', updated_at = NOW()
WHERE key = 'support_email' AND value = 'support@jejakkarir.id';
