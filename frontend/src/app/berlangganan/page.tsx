"use client";

import Link from "next/link";
import { Check, Clock, ShieldOff, Wrench } from "lucide-react";
import { LoadingState } from "@/components/shared/loading";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import {
  LandingFooterNav,
  LandingHeader,
} from "@/features/landing/components/landing-nav";
import {
  useMySubscription,
  usePublicPlans,
} from "@/features/saas/hooks/use-saas";
import type {
  FeatureAvailabilityStatus,
  PlanDTO,
} from "@/features/saas/types/saas.types";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatPriceLabel(plan: PlanDTO): string {
  if (plan.price === 0 || plan.billing_period === "free") {
    return "Rp 0";
  }
  const suffix = plan.billing_period === "yearly" ? "/tahun" : "/bulan";
  return `${idrFormatter.format(plan.price)}${suffix}`;
}

function formatLimit(val: number | null, unit: string): string {
  if (val === null) return `Tanpa batas ${unit}`;
  return `Maksimal ${val} ${unit}`;
}

function getFeatureIcon(status: FeatureAvailabilityStatus) {
  switch (status) {
    case "Active":
      return <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
    case "Under Development":
      return <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />;
    case "Coming Soon":
      return <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />;
    default:
      return <ShieldOff className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />;
  }
}

function getStatusNote(status: FeatureAvailabilityStatus): string | null {
  if (status === "Under Development") return "Dalam Pengembangan";
  if (status === "Coming Soon") return "Segera Hadir";
  if (status === "Disabled") return "Nonaktif";
  return null;
}

export default function BerlanggananPage() {
  const { data: user } = useCurrentUser(true);
  const isLoggedIn = Boolean(user);
  const { data: plans, isLoading, isError } = usePublicPlans();
  const { data: mySub } = useMySubscription(isLoggedIn);

  const currentPlanCode = mySub?.plan_code || user?.plan_code || "free";

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      <LandingHeader />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-12 lg:py-16 flex flex-col gap-10">
        <section className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-on-surface">
            Paket langganan Jejak Karir
          </h1>
          <p className="mt-3 text-base leading-relaxed text-on-surface-subtle">
            Pilih paket yang sesuai dengan kebutuhan pencarian kerja Anda. Data
            paket, harga, batas kuota, dan status ketersediaan fitur dikelola
            langsung oleh sistem.
          </p>
        </section>

        {isLoading ? (
          <LoadingState label="Memuat daftar paket langganan..." />
        ) : isError || !plans || plans.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-6 text-sm text-text-secondary">
            Daftar paket langganan sedang tidak dapat dimuat dari server.
            Pastikan backend API sedang berjalan.
          </div>
        ) : (
          <section
            aria-label="Daftar paket langganan"
            className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch"
          >
            {plans.map((plan) => {
              const isFree = plan.code === "free" || plan.price === 0;
              const isCurrentUserPlan =
                isLoggedIn && currentPlanCode === plan.code;
              const enabledFeatures = plan.features.filter((f) => f.is_enabled);

              return (
                <article
                  key={plan.id}
                  className={
                    plan.code === "pro" || isCurrentUserPlan
                      ? "rounded-xl border-2 border-primary bg-surface p-6 sm:p-7 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col justify-between gap-6"
                      : "rounded-xl border border-border bg-surface p-6 sm:p-7 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col justify-between gap-6"
                  }
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={
                          isFree
                            ? "inline-flex items-center rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-text-secondary border border-border"
                            : "inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-on-primary-soft"
                        }
                      >
                        {plan.billing_period === "free"
                          ? "Paket Dasar"
                          : plan.billing_period === "yearly"
                          ? "Tahunan"
                          : "Bulanan"}
                      </span>

                      {isCurrentUserPlan ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                          Paket Aktif Anda
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <h2 className="text-2xl font-bold text-on-surface">
                        {plan.name}
                      </h2>
                      <p className="mt-2 font-mono text-2xl font-bold text-on-surface tabular-nums">
                        {formatPriceLabel(plan)}
                      </p>
                      {plan.description ? (
                        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                          {plan.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs text-text-secondary flex flex-col gap-1">
                      <span>
                        {formatLimit(
                          plan.max_active_applications,
                          "lamaran aktif"
                        )}
                      </span>
                      <span>{formatLimit(plan.max_cvs, "file CV")}</span>
                      <span>
                        Kuota AI: {plan.ai_monthly_quota} permintaan/bulan
                      </span>
                    </div>

                    <ul className="border-t border-border pt-4 flex flex-col gap-2.5">
                      {enabledFeatures.map((feat) => {
                        const statusNote = getStatusNote(
                          feat.availability_status
                        );
                        return (
                          <li
                            key={feat.code}
                            className="flex items-start justify-between gap-2 text-sm text-on-surface"
                          >
                            <span className="flex items-start gap-2.5">
                              {getFeatureIcon(feat.availability_status)}
                              <span className="leading-snug">{feat.name}</span>
                            </span>
                            {statusNote ? (
                              <span className="shrink-0 rounded bg-surface-subtle border border-border px-2 py-0.5 text-[11px] font-medium text-text-secondary">
                                {statusNote}
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="pt-2">
                    {isLoggedIn ? (
                      isCurrentUserPlan ? (
                        <Link
                          href="/dashboard"
                          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
                        >
                          Buka Dashboard
                        </Link>
                      ) : isFree ? (
                        <Link
                          href="/settings"
                          className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
                        >
                          Kelola Langganan di Pengaturan
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border bg-surface-subtle px-4 text-sm font-medium text-text-secondary cursor-not-allowed"
                        >
                          Pembayaran Otomatis Segera Tersedia
                        </button>
                      )
                    ) : isFree ? (
                      <Link
                        href="/register"
                        className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
                      >
                        Mulai dengan Paket Gratis
                      </Link>
                    ) : (
                      <Link
                        href="/register"
                        className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-primary/40 bg-primary-soft px-4 text-sm font-medium text-primary hover:bg-primary-soft/80 transition-colors"
                      >
                        Daftar &amp; Ikuti Rilis Pro
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        <section className="rounded-xl border border-border bg-surface p-6 text-sm text-text-secondary leading-relaxed">
          <p>
            Catatan transparan: Fitur bertanda{" "}
            <strong className="font-semibold text-on-surface">
              Dalam Pengembangan
            </strong>{" "}
            belum dapat dijalankan dan sedang dibangun secara bertahap. Integrasi
            payment gateway otomatis untuk upgrade ke paket Pro juga disiapkan
            terpisah sebelum pembayaran dibuka ke publik.
          </p>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-6 text-xs text-text-secondary">
          <span>Jejak Karir, pelacak lamaran kerja pribadi.</span>
          <LandingFooterNav />
        </div>
      </footer>
    </div>
  );
}
