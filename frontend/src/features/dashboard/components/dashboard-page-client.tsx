"use client";

import Link from "next/link";
import {
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Layers,
  Plus,
  XCircle,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageSkeleton } from "@/components/shared/loading";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import {
  getEmploymentTypeLabel,
  getWorkLocationLabel,
} from "@/lib/constants/enums";
import { parseApiError } from "@/lib/api/api-error";
import { formatDisplayDate } from "@/lib/utils/format";
import { useDashboard } from "../hooks/use-dashboard";

export function DashboardPageClient() {
  const { data: user } = useCurrentUser(true);
  const { data, isLoading, isError, error, refetch } = useDashboard();

  if (isLoading) {
    return <PageSkeleton />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => refetch()}
      />
    );
  }

  const firstName = user?.full_name?.trim().split(/\s+/)[0] || "Rekanan";

  const summaryCards = [
    {
      label: "Total Lamaran",
      value: data.total_applications,
      tag: "Semua",
      icon: Layers,
      iconClass: "bg-primary-soft text-primary",
      tagClass: "text-text-secondary",
    },
    {
      label: "Lamaran Aktif",
      value: data.active_applications,
      tag: "Diproses",
      icon: Briefcase,
      iconClass: "bg-secondary-soft text-on-secondary-soft",
      tagClass:
        "rounded-full bg-secondary-soft px-2.5 py-0.5 text-on-secondary-soft",
    },
    {
      label: "Wawancara",
      value: data.interviews,
      tag: "Terjadwal",
      icon: CalendarClock,
      iconClass: "bg-warning-soft text-on-warning-soft",
      tagClass:
        "rounded-full bg-warning-soft px-2.5 py-0.5 text-on-warning-soft",
    },
    {
      label: "Penawaran Kerja",
      value: data.offering,
      tag: "Meninjau",
      icon: Award,
      iconClass: "bg-offering-soft text-on-offering-soft",
      tagClass:
        "rounded-full bg-offering-soft px-2.5 py-0.5 text-on-offering-soft",
    },
    {
      label: "Diterima",
      value: data.accepted,
      tag: "Terkonfirmasi",
      icon: CheckCircle2,
      iconClass: "bg-success-soft text-on-success-soft",
      tagClass:
        "rounded-full bg-success-soft px-2.5 py-0.5 text-on-success-soft",
    },
    {
      label: "Ditolak",
      value: data.rejected,
      tag: "Selesai",
      icon: XCircle,
      iconClass: "bg-danger-soft text-on-danger-soft",
      tagClass: "text-text-secondary",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Greeting & Primary Action */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Selamat datang kembali, {firstName}
          </h1>
          <p className="mt-1 text-sm text-on-surface-subtle">
            Anda memiliki {data.active_applications} lamaran aktif dan{" "}
            {data.interviews} proses wawancara yang sedang berjalan.
          </p>
        </div>

        <Link
          href="/applications/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Lamaran
        </Link>
      </section>

      {/* 6 Summary Cards */}
      <section
        aria-label="Ringkasan Lamaran"
        className="grid grid-cols-2 md:grid-cols-3 gap-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="rounded-lg border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col justify-between gap-4"
            >
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-medium text-text-secondary">
                  {card.label}
                </h2>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </header>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-on-surface tabular-nums">
                  {card.value}
                </span>
                <span className={`text-xs font-medium ${card.tagClass}`}>
                  {card.tag}
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Recent Applications */}
      {data.latest_applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Belum ada lamaran tercatat"
          description="Tambahkan lamaran kerja pertama Anda atau simpan lowongan ke Wishlist untuk mulai melacak progres."
          action={
            <Link
              href="/applications/new"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Lamaran
            </Link>
          }
        />
      ) : (
        <section className="rounded-lg border border-border bg-surface shadow-[0_1px_2px_rgba(23,32,51,0.04)] overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-on-surface">
                Lamaran Terbaru
              </h2>
              <p className="text-xs text-text-secondary">
                5 lamaran yang terakhir ditambahkan atau diperbarui
              </p>
            </div>
            <Link
              href="/applications"
              className="text-sm font-medium text-primary hover:underline shrink-0"
            >
              Lihat semua
            </Link>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border bg-surface-subtle">
                <tr>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Perusahaan
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Posisi Pekerjaan
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Tanggal Melamar
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Tipe Pekerjaan
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Lokasi Kerja
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.latest_applications.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-surface-subtle transition-colors duration-150"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-on-surface">
                      {item.company_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface">
                      {item.job_position}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-secondary tabular-nums">
                      {formatDisplayDate(item.applied_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {getEmploymentTypeLabel(item.employment_type)}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {getWorkLocationLabel(item.work_location)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/applications/${item.id}`}
                        className="inline-flex items-center rounded-md border border-border bg-surface px-3 py-1 text-xs font-medium text-on-surface hover:bg-surface-subtle transition-colors"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Card List */}
          <div className="md:hidden divide-y divide-border">
            {data.latest_applications.map((item) => (
              <Link
                key={item.id}
                href={`/applications/${item.id}`}
                className="flex flex-col gap-2 p-4 hover:bg-surface-subtle transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-on-surface">
                      {item.job_position}
                    </p>
                    <p className="truncate text-xs text-text-secondary">
                      {item.company_name}
                      {item.work_location
                        ? ` · ${getWorkLocationLabel(item.work_location)}`
                        : ""}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="flex items-center justify-between text-xs text-text-secondary border-t border-border pt-2">
                  <span>{getEmploymentTypeLabel(item.employment_type)}</span>
                  <span className="font-mono tabular-nums">
                    {formatDisplayDate(item.applied_at)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
