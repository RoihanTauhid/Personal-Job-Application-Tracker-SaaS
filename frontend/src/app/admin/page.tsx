"use client";

import Link from "next/link";
import {
  Briefcase,
  CreditCard,
  FileText,
  Sliders,
  Users,
  Wallet,
} from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { useAdminDashboard } from "@/features/admin/hooks/use-admin";
import { formatDateTimeID, formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useAdminDashboard();

  if (isLoading) {
    return <LoadingState label="Memuat ringkasan sistem Jejak Karir..." />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  const metricCards = [
    {
      label: "Total Pengguna",
      value: data.total_users,
      hint: `${data.active_users} aktif • ${data.suspended_users} dinonaktifkan`,
      icon: Users,
    },
    {
      label: "Distribusi Paket",
      value: `${data.free_plan_users} / ${data.pro_plan_users}`,
      hint: "Pengguna Free / Pengguna Pro aktif",
      icon: CreditCard,
    },
    {
      label: "Pendapatan 30 Hari",
      value: formatIDR(data.monthly_revenue),
      hint: `Total akumulasi: ${formatIDR(data.total_revenue)}`,
      icon: Wallet,
    },
    {
      label: "Total Lamaran & CV",
      value: `${data.total_applications} / ${data.total_cvs}`,
      hint: "Hitungan agregat tanpa akses isi privat",
      icon: Briefcase,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Dashboard Administrator
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Pantau statistik pengguna, langganan, pendapatan, dan status rilis
            fitur secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/features"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-on-surface hover:bg-surface-subtle transition-colors"
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            Kelola Fitur
          </Link>
          <Link
            href="/admin/users"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-medium text-on-primary hover:bg-primary-hover transition-colors"
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Kelola Pengguna
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <section
        aria-label="Ringkasan Metrik Sistem"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-text-secondary">
                  {card.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                {card.value}
              </p>
              <p className="text-xs text-text-secondary">{card.hint}</p>
            </div>
          );
        })}
      </section>

      {/* Feature Availability Breakdown */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            Status Ketersediaan Fitur Produk
          </h2>
          <Link
            href="/admin/features"
            className="text-xs font-medium text-primary hover:underline"
          >
            Ubah Status Fitur
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <p className="text-xs text-text-secondary">Active</p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
              {data.active_features}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <p className="text-xs text-text-secondary">Under Development</p>
            <p className="mt-1 font-mono text-xl font-bold text-amber-700 tabular-nums">
              {data.under_development_features}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <p className="text-xs text-text-secondary">Coming Soon</p>
            <p className="mt-1 font-mono text-xl font-bold text-primary tabular-nums">
              {data.coming_soon_features}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-subtle p-3">
            <p className="text-xs text-text-secondary">Disabled</p>
            <p className="mt-1 font-mono text-xl font-bold text-text-secondary tabular-nums">
              {data.disabled_features}
            </p>
          </div>
        </div>
      </section>

      {/* Recent Users & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface">
              Pengguna Terbaru
            </h2>
            <Link
              href="/admin/users"
              className="text-xs font-medium text-primary hover:underline"
            >
              Semua Pengguna
            </Link>
          </div>

          {data.recent_users.length === 0 ? (
            <p className="text-sm text-text-secondary py-4">
              Belum ada pengguna terdaftar.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {data.recent_users.map((u) => (
                <div
                  key={u.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="text-sm font-medium text-on-surface hover:text-primary truncate block"
                    >
                      {u.full_name}
                    </Link>
                    <p className="text-xs text-text-secondary truncate">
                      {u.email} • {u.plan_name}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={
                        u.account_status === "active"
                          ? "inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                          : "inline-flex rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger"
                      }
                    >
                      {u.account_status === "active" ? "Aktif" : "Suspended"}
                    </span>
                    <p className="mt-0.5 text-[11px] text-text-muted">
                      {formatDateTimeID(u.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface">
              Transaksi Terbaru
            </h2>
            <Link
              href="/admin/payments"
              className="text-xs font-medium text-primary hover:underline"
            >
              Semua Transaksi
            </Link>
          </div>

          {data.recent_payments.length === 0 ? (
            <p className="text-sm text-text-secondary py-4">
              Belum ada transaksi pembayaran tercatat.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {data.recent_payments.map((p) => (
                <div
                  key={p.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-on-surface truncate">
                      {p.user_email}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {p.payment_gateway || "Gateway"} •{" "}
                      {formatDateTimeID(p.created_at)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                      {formatIDR(p.amount)}
                    </p>
                    <span className="text-[11px] text-text-secondary">
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
