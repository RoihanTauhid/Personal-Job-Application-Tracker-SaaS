"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Briefcase,
  Calendar,
  CreditCard,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { BrandMark } from "@/components/shared/brand-logo";
import { useUserFeatures } from "@/features/saas/hooks/use-saas";
import type { UserFeatureDTO } from "@/features/saas/types/saas.types";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";

export interface SidebarUser {
  full_name: string;
  email: string;
  role?: "user" | "admin";
  plan_code?: string;
  plan_name?: string;
}

interface SidebarProps {
  user?: SidebarUser | null;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

const workspaceNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "Lamaran", icon: Briefcase },
  { href: "/cvs", label: "CV Saya", icon: FileText },
  { href: "/trash", label: "Trash", icon: Trash2 },
];

const roadmapNav = [
  {
    href: "/ai-smart-import",
    code: "ai_smart_import",
    label: "AI Smart Import",
    icon: Sparkles,
  },
  {
    href: "/calendar",
    code: "interview_calendar",
    label: "Kalender Wawancara",
    icon: Calendar,
  },
  {
    href: "/reminders",
    code: "reminders",
    label: "Pengingat",
    icon: Bell,
  },
  {
    href: "/export",
    code: "export",
    label: "Ekspor Data",
    icon: Download,
  },
];

function getFeatureBadge(feature?: UserFeatureDTO): {
  label: string;
  className: string;
} | null {
  if (!feature) {
    return {
      label: "Dev",
      className: "bg-amber-50 text-amber-800 border border-amber-200",
    };
  }
  if (feature.availability_status === "Under Development") {
    return {
      label: "Dev",
      className: "bg-amber-50 text-amber-800 border border-amber-200",
    };
  }
  if (feature.availability_status === "Coming Soon") {
    return {
      label: "Segera",
      className: "bg-primary-soft text-primary",
    };
  }
  if (feature.availability_status === "Disabled") {
    return {
      label: "Off",
      className: "bg-neutral-soft text-on-neutral-soft",
    };
  }
  if (!feature.plan_enabled) {
    return {
      label: "Pro",
      className: "bg-primary-soft text-primary font-semibold",
    };
  }
  return null;
}

export function Sidebar({ user, onLogout, isLoggingOut }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { data: userFeatures } = useUserFeatures(Boolean(user));

  const isRouteActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const initials = getInitials(user?.full_name);

  const featureMap = new Map(
    (userFeatures ?? []).map((f) => [f.code, f] as const)
  );

  const visibleRoadmap = roadmapNav.filter((item) => {
    if (!userFeatures) return true;
    const found = featureMap.get(item.code);
    return found ? found.is_visible : false;
  });

  return (
    <aside
      className={cn(
        "hidden md:flex h-full overflow-hidden shrink-0 flex-col justify-between border-r border-border bg-surface py-4 transition-all duration-200",
        collapsed ? "w-[72px] px-2 items-center" : "w-60 px-3"
      )}
    >
      <div
        className={cn(
          "flex flex-1 min-h-0 flex-col gap-5 overflow-y-auto",
          collapsed && "items-center w-full"
        )}
      >
        {/* Top Brand + Collapse Toggle */}
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5 w-full">
            <Link
              href="/"
              title="Beranda Jejak Karir"
              aria-label="Beranda Jejak Karir"
              className="flex items-center justify-center rounded-lg"
            >
              <BrandMark className="h-9 w-9" />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Perluas menu sidebar"
              aria-label="Perluas menu sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 px-2">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-semibold text-on-surface min-w-0"
            >
              <BrandMark className="h-7 w-7 shrink-0" />
              <span className="truncate">Jejak Karir</span>
            </Link>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="rounded bg-primary-soft px-1.5 py-0.5 text-[10px] font-semibold text-on-primary-soft">
                {user?.plan_name || "Free"}
              </span>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Ciutkan ke mode ikon"
                aria-label="Ciutkan sidebar ke mode ikon"
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <nav
          aria-label="Navigasi Utama"
          className={cn(
            "flex flex-col",
            collapsed ? "gap-3 items-center w-full" : "gap-5"
          )}
        >
          {/* Ruang Kerja */}
          <div className="flex flex-col gap-1 w-full">
            {!collapsed ? (
              <span className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-on-surface-subtle">
                Ruang Kerja
              </span>
            ) : null}
            {workspaceNav.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center rounded-lg text-sm font-medium transition-colors duration-150",
                    collapsed
                      ? "h-10 w-10 mx-auto justify-center"
                      : "gap-3 px-3 py-2",
                    active
                      ? "bg-primary-soft text-primary"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
                  )}
                >
                  <Icon
                    className={cn("shrink-0", collapsed ? "h-5 w-5" : "h-4 w-4")}
                    aria-hidden="true"
                  />
                  {!collapsed ? <span>{item.label}</span> : null}
                </Link>
              );
            })}
          </div>

          {/* Fitur Lanjutan */}
          {visibleRoadmap.length > 0 ? (
            <div className="flex flex-col gap-1 w-full">
              {collapsed ? (
                <div className="my-0.5 h-px w-6 mx-auto bg-border" />
              ) : (
                <span className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-on-surface-subtle">
                  Fitur Lanjutan
                </span>
              )}
              {visibleRoadmap.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href);
                const badge = getFeatureBadge(featureMap.get(item.code));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={
                      collapsed
                        ? `${item.label}${badge ? ` (${badge.label})` : ""}`
                        : undefined
                    }
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center rounded-lg text-sm font-medium transition-colors duration-150",
                      collapsed
                        ? "h-10 w-10 mx-auto justify-center"
                        : "justify-between gap-2 px-3 py-2",
                      active
                        ? "bg-primary-soft text-primary"
                        : "text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
                    )}
                  >
                    {collapsed ? (
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    ) : (
                      <>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badge ? (
                          <span
                            className={cn(
                              "shrink-0 rounded px-1.5 py-0.5 text-[10px] leading-none",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        ) : null}
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : null}

          {/* Akun */}
          <div className="flex flex-col gap-1 w-full">
            {collapsed ? (
              <div className="my-0.5 h-px w-6 mx-auto bg-border" />
            ) : (
              <span className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-on-surface-subtle">
                Akun
              </span>
            )}
            <Link
              href="/settings"
              title={collapsed ? "Profil & Pengaturan" : undefined}
              aria-label="Profil & Pengaturan"
              aria-current={isRouteActive("/settings") ? "page" : undefined}
              className={cn(
                "flex items-center rounded-lg text-sm font-medium transition-colors duration-150",
                collapsed
                  ? "h-10 w-10 mx-auto justify-center"
                  : "gap-3 px-3 py-2",
                isRouteActive("/settings")
                  ? "bg-primary-soft text-primary"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
              )}
            >
              <User
                className={cn("shrink-0", collapsed ? "h-5 w-5" : "h-4 w-4")}
                aria-hidden="true"
              />
              {!collapsed ? <span>Profil &amp; Pengaturan</span> : null}
            </Link>
            <Link
              href="/berlangganan"
              title={collapsed ? "Paket Langganan" : undefined}
              aria-label="Paket Langganan"
              className={cn(
                "flex items-center rounded-lg text-sm font-medium text-text-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150",
                collapsed
                  ? "h-10 w-10 mx-auto justify-center"
                  : "gap-3 px-3 py-2"
              )}
            >
              <CreditCard
                className={cn("shrink-0", collapsed ? "h-5 w-5" : "h-4 w-4")}
                aria-hidden="true"
              />
              {!collapsed ? <span>Paket Langganan</span> : null}
            </Link>
          </div>

          {/* Administrasi */}
          {user?.role === "admin" ? (
            <div className="flex flex-col gap-1 w-full">
              {collapsed ? (
                <div className="my-0.5 h-px w-6 mx-auto bg-border" />
              ) : (
                <span className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-on-surface-subtle">
                  Administrasi
                </span>
              )}
              <Link
                href="/admin"
                title={collapsed ? "Panel Admin" : undefined}
                aria-label="Panel Admin"
                className={cn(
                  "flex items-center rounded-lg text-sm font-medium transition-colors duration-150",
                  collapsed
                    ? "h-10 w-10 mx-auto justify-center"
                    : "gap-3 px-3 py-2",
                  isRouteActive("/admin")
                    ? "bg-primary-soft text-primary"
                    : "text-text-secondary hover:bg-surface-subtle hover:text-on-surface"
                )}
              >
                <ShieldCheck
                  className={cn("shrink-0", collapsed ? "h-5 w-5" : "h-4 w-4")}
                  aria-hidden="true"
                />
                {!collapsed ? <span>Panel Admin</span> : null}
              </Link>
            </div>
          ) : null}
        </nav>
      </div>

      {/* Bottom User + Logout */}
      <div
        className={cn(
          "border-t border-border pt-4 flex flex-col gap-2 w-full",
          collapsed && "items-center"
        )}
      >
        <Link
          href="/settings"
          title={collapsed ? user?.full_name ?? "Profil" : undefined}
          className={cn(
            "flex items-center rounded-lg hover:bg-surface-subtle transition-colors duration-150",
            collapsed ? "p-1 justify-center" : "gap-3 p-2"
          )}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-primary-soft text-xs font-semibold text-primary">
            {initials}
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-on-surface">
                {user?.full_name ?? "Akun"}
              </p>
              <p className="truncate text-xs text-text-secondary">
                {user?.email ?? ""}
              </p>
            </div>
          ) : null}
        </Link>

        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            title={collapsed ? "Keluar" : undefined}
            aria-label="Keluar"
            className={cn(
              "flex items-center rounded-lg text-sm font-medium text-text-secondary hover:bg-danger-soft hover:text-danger transition-colors duration-150 cursor-pointer disabled:opacity-50",
              collapsed
                ? "h-10 w-10 justify-center"
                : "w-full gap-3 px-3 py-2"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? (
              <span>{isLoggingOut ? "Sedang keluar..." : "Keluar"}</span>
            ) : null}
          </button>
        ) : null}
      </div>
    </aside>
  );
}
