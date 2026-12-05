import { FeatureGate } from "@/features/saas/components/feature-gate";

export default function AISmartImportPage() {
  return (
    <FeatureGate
      featureCode="ai_smart_import"
      title="AI Smart Import"
      description="Ekstraksi otomatis nama perusahaan, posisi, lokasi, dan kualifikasi dari teks postingan lowongan menggunakan AI dengan konfirmasi Anda sebelum disimpan."
    />
  );
}
