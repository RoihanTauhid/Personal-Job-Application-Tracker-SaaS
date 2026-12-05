import { FeatureGate } from "@/features/saas/components/feature-gate";

export default function ExportPage() {
  return (
    <FeatureGate
      featureCode="export"
      title="Ekspor Data"
      description="Ekspor riwayat lamaran dan ringkasan progres rekrutmen ke CSV atau Excel."
    />
  );
}
