import { FeatureGate } from "@/features/saas/components/feature-gate";

export default function RemindersPage() {
  return (
    <FeatureGate
      featureCode="reminders"
      title="Pengingat"
      description="Pengingat follow-up HR, batas pengiriman tugas teknis, dan agenda wawancara."
    />
  );
}
