UPDATE system_settings
SET value = 'Jejak Karir', updated_at = NOW()
WHERE key IN ('app_name', 'site_name') AND value = 'CareerTrack';

UPDATE system_settings
SET value = 'support@jejakkarir.id', updated_at = NOW()
WHERE key = 'support_email' AND value = 'support@careertrack.id';
