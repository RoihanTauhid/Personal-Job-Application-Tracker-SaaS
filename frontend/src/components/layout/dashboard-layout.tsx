"use client";

import type { ReactNode } from "react";
import { Header } from "./header";
import { MobileNav } from "./mobile-nav";
import { Sidebar, type SidebarUser } from "./sidebar";

interface DashboardLayoutProps {
  user?: SidebarUser | null;
  onLogout?: () => void;
  isLoggingOut?: boolean;
  children: ReactNode;
}

export function DashboardLayout({
  user,
  onLogout,
  isLoggingOut,
  children,
}: DashboardLayoutProps) {
  return (
    <div className="h-dvh overflow-hidden flex flex-col md:flex-row bg-background">
      <Sidebar user={user} onLogout={onLogout} isLoggingOut={isLoggingOut} />

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <Header
          user={user}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
        <div className="flex-1 min-h-0 overflow-y-auto pb-20 md:pb-0">
          <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      <MobileNav />
    </div>
  );
}
