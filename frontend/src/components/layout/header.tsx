"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  ChevronDown,
  CreditCard,
  Download,
  LogOut,
  Search,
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
import type { SidebarUser } from "./sidebar";

interface HeaderProps {
  user?: SidebarUser | null;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

const headerRoadmapItems = [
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
  if (!feature || feature.availability_status === "Under Development") {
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

export function Header({ user, onLogout, isLoggingOut }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const { data: userFeatures } = useUserFeatures(Boolean(user));
  const initials = getInitials(user?.full_name);

  const featureMap = new Map(
    (userFeatures ?? []).map((f) => [f.code, f] as const)
  );
  const visibleRoadmap = headerRoadmapItems.filter((item) => {
    if (!userFeatures) return true;
    const found = featureMap.get(item.code);
    return found ? found.is_visible : false;
  });

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/applications?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/applications");
    }
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="shrink-0 sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 lg:px-6">
      <div className="flex flex-1 items-center gap-3 max-w-md min-w-0">
        <Link
          href="/"
          aria-label="Beranda Jejak Karir"
          className="flex shrink-0 items-center justify-center md:hidden"
        >
          <BrandMark className="h-8 w-8" />
        </Link>

        <form onSubmit={handleSearch} className="relative flex-1 min-w-0">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          >
            <Search className="h-4 w-4" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari lamaran"
            placeholder="Cari perusahaan atau posisi..."
            className="w-full rounded-lg border border-border bg-surface-subtle py-2 pl-9 pr-3 text-xs sm:text-sm text-on-surface placeholder:text-text-muted transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </form>
      </div>

      {/* Desktop Profile Link (>= 768px): keeps original direct link to settings */}
      <Link
        href="/settings"
        className="hidden md:flex items-center gap-2.5 border-l border-border pl-3"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-primary-soft text-xs font-semibold text-primary">
          {initials}
        </span>
        <span className="text-sm font-medium text-on-surface">
          {user?.full_name ?? "Profil"}
        </span>
      </Link>

      {/* Mobile Profile Menu Trigger (< 768px): opens drawer-style menu without hamburger icon */}
      <div ref={menuContainerRef} className="relative shrink-0 md:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="Buka menu profil dan fitur lainnya"
          className="flex items-center gap-1.5 rounded-full border border-border bg-surface p-1 hover:bg-surface-subtle transition-colors cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
            {initials}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 mr-1 text-text-muted transition-transform duration-150",
              menuOpen && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>

        {menuOpen ? (
          <div
            role="menu"
            aria-label="Menu Profil"
            className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface shadow-[0_10px_25px_-5px_rgba(23,32,51,0.12)] py-2 z-40"
          >
            {/* Account Summary */}
            <div className="px-4 py-2.5 border-b border-border flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">
                  {user?.full_name ?? "Akun"}
                </p>
                <p className="truncate text-xs text-text-secondary">
                  {user?.email ?? ""}
                </p>
              </div>
              <span className="shrink-0 rounded bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                {user?.plan_name || "Free"}
              </span>
            </div>

            {/* Trash & Secondary Workspace */}
            <div className="py-1.5 px-2">
              <Link
                href="/trash"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  isActive("/trash")
                    ? "bg-primary-soft text-primary"
                    : "text-on-surface hover:bg-surface-subtle"
                )}
              >
                <Trash2 className="h-4 w-4 text-text-secondary" aria-hidden="true" />
                <span>Trash</span>
              </Link>
            </div>

            {/* Fitur Lanjutan */}
            {visibleRoadmap.length > 0 ? (
              <div className="border-t border-border py-1.5 px-2">
                <p className="px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-text-muted">
                  Fitur Lanjutan
                </p>
                {visibleRoadmap.map((item) => {
                  const Icon = item.icon;
                  const badge = getFeatureBadge(featureMap.get(item.code));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                        isActive(item.href)
                          ? "bg-primary-soft text-primary"
                          : "text-on-surface hover:bg-surface-subtle"
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className="h-4 w-4 shrink-0 text-text-secondary"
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
                    </Link>
                  );
                })}
              </div>
            ) : null}

            {/* Pengaturan & Langganan */}
            <div className="border-t border-border py-1.5 px-2">
              <Link
                href="/settings"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  isActive("/settings")
                    ? "bg-primary-soft text-primary"
                    : "text-on-surface hover:bg-surface-subtle"
                )}
              >
                <User className="h-4 w-4 text-text-secondary" aria-hidden="true" />
                <span>Pengaturan Profil</span>
              </Link>
              <Link
                href="/berlangganan"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
              >
                <CreditCard
                  className="h-4 w-4 text-text-secondary"
                  aria-hidden="true"
                />
                <span>Paket Berlangganan</span>
              </Link>

              {user?.role === "admin" ? (
                <Link
                  href="/admin"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-primary hover:bg-primary-soft transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Panel Admin</span>
                </Link>
              ) : null}
            </div>

            {onLogout ? (
              <div className="border-t border-border pt-1.5 px-2">
                <button
                  type="button"
                  role="menuitem"
                  disabled={isLoggingOut}
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-danger hover:bg-danger-soft transition-colors cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isLoggingOut ? "Sedang keluar..." : "Keluar"}</span>
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
