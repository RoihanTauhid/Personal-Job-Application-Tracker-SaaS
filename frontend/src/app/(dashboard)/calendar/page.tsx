import { FeatureGate } from "@/features/saas/components/feature-gate";

export default function InterviewCalendarPage() {
  return (
    <FeatureGate
      featureCode="interview_calendar"
      title="Kalender Wawancara"
      description="Penjadwalan wawancara terstruktur lengkap dengan pengingat agenda per lamaran kerja."
    />
  );
}
