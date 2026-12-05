import { Suspense, type ReactNode } from "react";
import { AdminGuard } from "@/features/admin/components/admin-guard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
