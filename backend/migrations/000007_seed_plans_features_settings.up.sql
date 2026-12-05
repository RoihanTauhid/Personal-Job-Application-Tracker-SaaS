INSERT INTO plans (name, code, description, price, billing_period, max_active_applications, max_cvs, ai_monthly_quota, is_active)
VALUES
    ('Free', 'free', 'Paket dasar gratis untuk mengelola lamaran kerja inti, status timeline, dan CV pribadi.', 0, 'free', 20, 2, 3, true),
    ('Pro', 'pro', 'Paket berlangganan dengan kapasitas lebih tinggi serta akses fitur produktivitas dan kuota AI setelah diaktifkan.', 29000, 'monthly', NULL, NULL, 50, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO feature_definitions (code, name, description, category, availability_status, is_visible)
VALUES
    ('dashboard', 'Dashboard', 'Ringkasan statistik lamaran kerja dan daftar lamaran terbaru.', 'core', 'Active', true),
    ('applications', 'Job Applications', 'Pencatatan lamaran kerja, status timeline, pencarian, dan filter.', 'core', 'Active', true),
    ('cvs', 'CV Management', 'Unggah, kelola versi, unduh, dan tautkan file CV secara privat.', 'core', 'Active', true),
    ('trash', 'Trash', 'Pemulihan lamaran terhapus selama 30 hari dan penghapusan permanen.', 'core', 'Active', true),
    ('ai_smart_import', 'AI Smart Import', 'Ekstraksi informasi lowongan otomatis dari teks deskripsi yang ditempelkan.', 'ai', 'Under Development', true),
    ('interview_calendar', 'Interview Calendar', 'Kalender jadwal wawancara bulanan, mingguan, dan agenda rekrutmen.', 'productivity', 'Under Development', true),
    ('reminders', 'Reminder & Follow-up', 'Pengingat jadwal wawancara, tenggat asesmen, dan follow-up lamaran.', 'productivity', 'Under Development', true),
    ('export', 'Export PDF/Excel', 'Ekspor daftar dan riwayat lamaran kerja ke format PDF atau Excel.', 'productivity', 'Under Development', true)
ON CONFLICT (code) DO NOTHING;

-- Map Free plan features (core + ai_smart_import access once Active)
INSERT INTO plan_features (plan_id, feature_code, is_enabled, usage_limit)
SELECT p.id, f.code, true, CASE WHEN f.code = 'ai_smart_import' THEN 3 ELSE NULL END
FROM plans p
JOIN feature_definitions f ON f.code IN ('dashboard', 'applications', 'cvs', 'trash', 'ai_smart_import')
WHERE p.code = 'free'
ON CONFLICT (plan_id, feature_code) DO NOTHING;

INSERT INTO plan_features (plan_id, feature_code, is_enabled, usage_limit)
SELECT p.id, f.code, false, NULL
FROM plans p
JOIN feature_definitions f ON f.code IN ('interview_calendar', 'reminders', 'export')
WHERE p.code = 'free'
ON CONFLICT (plan_id, feature_code) DO NOTHING;

-- Map Pro plan features (all features enabled once Active)
INSERT INTO plan_features (plan_id, feature_code, is_enabled, usage_limit)
SELECT p.id, f.code, true, CASE WHEN f.code = 'ai_smart_import' THEN 50 ELSE NULL END
FROM plans p
CROSS JOIN feature_definitions f
WHERE p.code = 'pro'
ON CONFLICT (plan_id, feature_code) DO NOTHING;

-- Ensure any existing users get an active Free subscription
INSERT INTO subscriptions (user_id, plan_id, status, started_at, auto_renew)
SELECT u.id, p.id, 'Active', NOW(), false
FROM users u
CROSS JOIN plans p
WHERE p.code = 'free'
  AND NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = u.id);

INSERT INTO system_settings (key, value)
VALUES
    ('app_name', 'CareerTrack'),
    ('support_email', 'support@careertrack.id'),
    ('privacy_info', 'Seluruh data lamaran, catatan pribadi, dan dokumen CV bersifat privat dan hanya dapat diakses oleh pemilik akun.'),
    ('terms_info', 'Layanan digunakan untuk pengelolaan lamaran kerja pribadi sesuai ketentuan yang berlaku.'),
    ('maintenance_mode', 'false'),
    ('system_notifications_enabled', 'true')
ON CONFLICT (key) DO NOTHING;
