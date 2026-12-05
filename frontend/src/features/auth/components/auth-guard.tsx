"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { PageSkeleton } from "@/components/shared/loading";
import { useCurrentUser, useLogout } from "../hooks/use-auth";

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser(true);
  const logoutMutation = useLogout();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace("/login");
    }
  }, [isLoading, isError, user, router]);

  if (isLoading || isError || !user) {
    return (
      <div className="min-h-screen bg-background p-6 max-w-7xl mx-auto">
        <PageSkeleton />
      </div>
    );
  }

  return (
    <DashboardLayout
      user={user}
      onLogout={() => logoutMutation.mutate()}
      isLoggingOut={logoutMutation.isPending}
    >
      {children}
    </DashboardLayout>
  );
}
