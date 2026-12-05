"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  Sliders,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/shared/brand-logo";
import { PageSkeleton } from "@/components/shared/loading";
import { useCurrentUser, useLogout } from "@/features/auth/hooks/use-auth";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";

const adminNavItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/plans", label: "Paket Langganan", icon: Package },
  { href: "/admin/subscriptions", label: "Langganan", icon: CreditCard },
  { href: "/admin/payments", label: "Pembayaran", icon: Receipt },
  { href: "/admin/features", label: "Manajemen Fitur", icon: Sliders },
  { href: "/admin/analytics", label: "Analitik", icon: BarChart3 },
  { href: "/admin/settings", label: "Pengaturan Sistem", icon: Settings },
  { href: "/admin/activity-logs", label: "Log Aktivitas", icon: Activity },
];

export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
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

  if (user.role !== "admin") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 text-center shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-on-surface">
            Akses Khusus Administrator
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            Akun Anda memiliki peran pengguna standar. Halaman Admin Panel hanya
            dapat diakses oleh akun administrator.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
            >
              Kembali ke Dashboard Saya
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initials = getInitials(user.full_name);

  return (
    <div className="h-dvh overflow-hidden flex flex-col md:flex-row bg-background">
      <aside className="hidden md:flex h-full overflow-hidden w-64 shrink-0 flex-col justify-between border-r border-border bg-surface px-3 py-4">
        <div className="flex flex-1 min-h-0 flex-col gap-5 overflow-y-auto">
          <div className="flex items-center justify-between px-2">
            <Link
              href="/admin"
              className="flex items-center gap-2 text-base font-semibold text-on-surface"
            >
              <BrandMark className="h-7 w-7" />
              <span>Jejak Karir</span>
            </Link>
            <span className="rounded bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
              ADMIN
            </span>
          </div>

          <nav aria-label="Navigasi Admin" className="flex flex-col gap-1">
            <span className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-on-surface-subtle">
              Kontrol Sistem
            </span>
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-primary-soft text-primary"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border pt-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-text-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ruang Kerja User</span>
            </Link>
          </div>
        </div>

        <div className="border-t border-border pt-4 flex flex-col gap-2">
          <div className="flex items-center gap-3 px-2 py-1">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-primary-soft text-xs font-semibold text-primary">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-on-surface">
                {user.full_name}
              </p>
              <p className="truncate text-xs text-text-secondary">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-text-secondary hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {logoutMutation.isPending ? "Sedang keluar..." : "Keluar"}
            </span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <header className="shrink-0 flex items-center justify-between border-b border-border bg-surface px-4 lg:px-6 h-14">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-on-surface">
              Panel Administrator
            </span>
            <span className="hidden sm:inline text-xs text-text-secondary">
              • Kelola pengguna, paket, langganan, fitur &amp; audit sistem
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="md:hidden text-xs font-medium text-primary hover:underline"
            >
              Ke Workspace
            </Link>
            <span className="hidden sm:inline rounded-full bg-surface-subtle border border-border px-2.5 py-1 text-xs font-medium text-text-secondary">
              Privasi User Dilindungi
            </span>
            <button
              type="button"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-text-secondary hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{logoutMutation.isPending ? "Keluar..." : "Keluar"}</span>
            </button>
          </div>
        </header>

        <nav
          aria-label="Navigasi Admin Mobile"
          className="shrink-0 md:hidden flex items-center gap-2 overflow-x-auto border-b border-border bg-surface px-4 py-2"
        >
          {adminNavItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
                  active
                    ? "bg-primary text-on-primary"
                    : "bg-surface-subtle text-text-secondary"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
