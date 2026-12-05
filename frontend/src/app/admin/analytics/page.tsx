"use client";

import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { useAdminAnalytics } from "@/features/admin/hooks/use-admin";
import { formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminAnalyticsPage() {
  const { data, isLoading, isError, error, refetch } = useAdminAnalytics();

  if (isLoading) {
    return <LoadingState label="Menghitung analitik SaaS..." />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  const maxPlanUsers = Math.max(
    1,
    ...data.plan_breakdown.map((item) => item.users)
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Analitik SaaS &amp; Pendapatan
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Tingkat konversi Free ke Pro, distribusi paket aktif, serta tren
          pendaftaran dan pendapatan bulanan.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-text-secondary">Total Akun User</p>
          <p className="mt-2 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {data.total_users}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-text-secondary">Pengguna Paket Berbayar</p>
          <p className="mt-2 font-mono text-2xl font-bold text-primary tabular-nums">
            {data.paid_users}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-text-secondary">Konversi Free → Pro</p>
          <p className="mt-2 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {data.free_to_pro_rate}%
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-text-secondary">Total Pendapatan Paid</p>
          <p className="mt-2 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {formatIDR(data.total_revenue)}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-border bg-surface p-5 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-on-surface">
            Distribusi Pengguna per Paket
          </h2>
          <div className="flex flex-col gap-3">
            {data.plan_breakdown.map((item) => {
              const pct = Math.round((item.users / maxPlanUsers) * 100);
              return (
                <div key={item.plan_code} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-on-surface">
                      {item.plan_name} ({item.plan_code})
                    </span>
                    <span className="font-mono text-text-secondary">
                      {item.users} pengguna
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-surface p-5 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-on-surface">
            Pendaftaran Harian (14 Hari Terakhir)
          </h2>
          {data.daily_signups.length === 0 ? (
            <p className="text-sm text-text-secondary">
              Belum ada pendaftaran baru dalam 14 hari terakhir.
            </p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {data.daily_signups.map((pt) => (
                <div
                  key={pt.date}
                  className="py-2 flex items-center justify-between"
                >
                  <span className="font-mono text-xs text-text-secondary">
                    {pt.date}
                  </span>
                  <span className="font-mono font-semibold text-on-surface">
                    +{pt.count} akun
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-border bg-surface p-5 flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-on-surface">
          Pendapatan Bulanan (6 Bulan Terakhir)
        </h2>
        {data.monthly_revenue.length === 0 ? (
          <p className="text-sm text-text-secondary">
            Belum ada transaksi Paid dalam 6 bulan terakhir.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {data.monthly_revenue.map((m) => (
              <div
                key={m.month}
                className="rounded-lg border border-border bg-surface-subtle p-3"
              >
                <p className="font-mono text-xs text-text-secondary">
                  {m.month}
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-on-surface">
                  {formatIDR(m.revenue)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
