"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Lock,
  ShieldOff,
  Sparkles,
  Wrench,
} from "lucide-react";
import { LoadingState } from "@/components/shared/loading";
import { useUserFeatures } from "../hooks/use-saas";
import type { UserFeatureDTO } from "../types/saas.types";

interface FeatureGateProps {
  featureCode: string;
  title: string;
  description?: string;
  children?: ReactNode;
}

function formatPlanLabel(plans: string[]): string {
  if (plans.length === 0) return "Belum ditetapkan";
  return plans
    .map((p) => (p === "pro" ? "Pro" : p === "free" ? "Free" : p))
    .join(" & ");
}

export function UnderDevelopmentState({
  title,
  description,
  allowedPlans,
}: {
  title: string;
  description?: string | null;
  allowedPlans: string[];
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
          Dalam Pengembangan
        </span>
        <span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-text-secondary border border-border">
          Rencana Paket: {formatPlanLabel(allowedPlans)}
        </span>
      </div>

      <h1 className="mt-5 text-2xl font-bold tracking-tight text-on-surface">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        {description ||
          "Fitur ini termasuk dalam peta pengembangan Jejak Karir dan sedang kami siapkan agar berjalan andal sebelum dibuka ke pengguna."}
      </p>

      <div className="mt-6 rounded-lg border border-border bg-surface-subtle p-4 text-xs leading-relaxed text-text-secondary">
        <p className="font-semibold text-on-surface">Status Rilis Saat Ini</p>
        <p className="mt-1">
          Antarmuka telah terdaftar pada sistem kontrol akses. Ketika fitur ini
          dinyatakan siap dan diaktifkan oleh administrator, aksesnya akan
          terbuka otomatis sesuai hak paket langganan Anda.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </Link>
        <Link
          href="/berlangganan"
          className="inline-flex h-10 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
        >
          Lihat Paket Langganan
        </Link>
      </div>
    </div>
  );
}

export function ComingSoonState({
  title,
  description,
  allowedPlans,
}: {
  title: string;
  description?: string | null;
  allowedPlans: string[];
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Segera Hadir
        </span>
        <span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-medium text-text-secondary border border-border">
          Rencana Paket: {formatPlanLabel(allowedPlans)}
        </span>
      </div>

      <h1 className="mt-5 text-2xl font-bold tracking-tight text-on-surface">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        {description ||
          "Fitur ini sedang memasuki tahap persiapan rilis dan akan segera dibuka."}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>
    </div>
  );
}

export function FeatureDisabledState({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-soft px-3 py-1 text-xs font-semibold text-on-neutral-soft">
        <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
        Dinonaktifkan
      </span>

      <h1 className="mt-5 text-2xl font-bold tracking-tight text-on-surface">
        {title} sedang tidak tersedia
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        Administrator sistem menonaktifkan fitur ini untuk sementara waktu.
        Gunakan fitur ruang kerja inti lainnya untuk mencatat lamaran dan CV Anda.
      </p>

      <div className="mt-6">
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>
    </div>
  );
}

export function UpgradeRequiredState({
  title,
  description,
  allowedPlans,
}: {
  title: string;
  description?: string | null;
  allowedPlans: string[];
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border-2 border-primary/30 bg-surface p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        Memerlukan Paket {formatPlanLabel(allowedPlans)}
      </span>

      <h1 className="mt-5 text-2xl font-bold tracking-tight text-on-surface">
        Upgrade untuk membuka {title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">
        {description ||
          "Fitur ini sudah aktif, namun hanya tersedia pada paket langganan berbayar."}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href="/berlangganan"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Lihat Paket &amp; Upgrade</span>
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}

export function FeatureGate({
  featureCode,
  title,
  description,
  children,
}: FeatureGateProps) {
  const { data: features, isLoading } = useUserFeatures(true);

  if (isLoading) {
    return <LoadingState label={`Memeriksa status fitur ${title}...`} />;
  }

  const feature: UserFeatureDTO | undefined = features?.find(
    (f) => f.code === featureCode
  );

  if (!feature || feature.availability_status === "Under Development") {
    return (
      <UnderDevelopmentState
        title={feature?.name || title}
        description={feature?.description ?? description}
        allowedPlans={feature?.allowed_plans ?? []}
      />
    );
  }

  if (feature.availability_status === "Coming Soon") {
    return (
      <ComingSoonState
        title={feature.name}
        description={feature.description ?? description}
        allowedPlans={feature.allowed_plans}
      />
    );
  }

  if (feature.availability_status === "Disabled") {
    return <FeatureDisabledState title={feature.name} />;
  }

  if (!feature.plan_enabled) {
    return (
      <UpgradeRequiredState
        title={feature.name}
        description={feature.description ?? description}
        allowedPlans={feature.allowed_plans}
      />
    );
  }

  if (children) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
        Fitur Aktif
      </span>
      <h1 className="mt-4 text-2xl font-bold text-on-surface">{feature.name}</h1>
      <p className="mt-2 text-sm text-text-secondary">
        {feature.description ||
          "Akses Anda untuk fitur ini sudah terbuka pada level otorisasi paket."}
      </p>
    </div>
  );
}
