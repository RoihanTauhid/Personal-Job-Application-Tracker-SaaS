"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";

export function LandingHeader() {
  const { data: user } = useCurrentUser(true);
  const isLoggedIn = Boolean(user);
  const homeDest = user?.role === "admin" ? "/admin" : "/dashboard";
  const homeLabel = user?.role === "admin" ? "Panel Admin" : "Dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center"
        >
          <BrandLogo size="md" />
        </Link>

        <nav aria-label="Navigasi utama" className="flex items-center gap-3">
          {isLoggedIn ? (
            <Link
              href={homeDest}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-3.5 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
            >
              {homeLabel}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-lg px-3.5 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
            >
              Masuk
            </Link>
          )}
          <Link
            href="/berlangganan"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
          >
            Berlangganan
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function LandingActionButtons({
  secondaryVariant = "hero",
}: {
  secondaryVariant?: "hero" | "banner";
}) {
  const { data: user } = useCurrentUser(true);
  const isLoggedIn = Boolean(user);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/berlangganan"
        className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
      >
        Berlangganan
      </Link>
      {isLoggedIn ? (
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
        >
          Dashboard
        </Link>
      ) : (
        <Link
          href="/login"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
        >
          {secondaryVariant === "hero" ? "Masuk ke Akun" : "Masuk"}
        </Link>
      )}
    </div>
  );
}

export function LandingFooterNav() {
  const { data: user } = useCurrentUser(true);
  const isLoggedIn = Boolean(user);

  return (
    <div className="flex items-center gap-4">
      {isLoggedIn ? (
        <Link href="/dashboard" className="hover:text-on-surface">
          Dashboard
        </Link>
      ) : (
        <Link href="/login" className="hover:text-on-surface">
          Masuk
        </Link>
      )}
      <Link href="/berlangganan" className="hover:text-on-surface">
        Berlangganan
      </Link>
    </div>
  );
}
