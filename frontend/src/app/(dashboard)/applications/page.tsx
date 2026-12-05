import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading";
import { ApplicationsPageClient } from "@/features/applications/components/applications-page-client";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat daftar lamaran..." />}>
      <ApplicationsPageClient />
    </Suspense>
  );
}
