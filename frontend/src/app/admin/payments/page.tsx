"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { useAdminPayments } from "@/features/admin/hooks/use-admin";
import { formatDateTimeID, formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useAdminPayments({
    search: search || undefined,
    status: statusFilter || undefined,
    page,
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Riwayat Pembayaran
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Catatan seluruh transaksi langganan dari payment gateway (siap
          menampilkan transaksi otomatis ketika integrasi pembayaran aktif).
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted"
              aria-hidden="true"
            />
            <Input
              id="pay-search"
              aria-label="Cari Email atau ID Transaksi"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari email atau ID transaksi..."
              className="h-9 pl-9 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="sm:w-44">
          <CustomSelect
            id="pay-status"
            ariaLabel="Filter Status Pembayaran"
            size="sm"
            align="right"
            placeholder="Status"
            value={statusFilter}
            options={[
              { value: "", label: "Semua Status" },
              { value: "Paid", label: "Paid" },
              { value: "Pending", label: "Pending" },
              { value: "Failed", label: "Failed" },
              { value: "Expired", label: "Expired" },
              { value: "Refunded", label: "Refunded" },
            ]}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Memuat riwayat pembayaran..." />
      ) : isError || !data ? (
        <ErrorState
          message={parseApiError(error).message}
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-secondary">
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-4">Paket</th>
                  <th className="py-3 px-4">Gateway / Referensi</th>
                  <th className="py-3 px-4">Nominal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Waktu Bayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-sm text-text-secondary"
                    >
                      Belum ada transaksi pembayaran tercatat.
                    </td>
                  </tr>
                ) : (
                  data.data.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-subtle/50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-on-surface">
                          {p.user_name}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {p.user_email}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">{p.plan_name}</td>
                      <td className="py-3 px-4 text-xs">
                        <p className="font-medium text-on-surface">
                          {p.payment_gateway || "-"}
                        </p>
                        <p className="font-mono text-text-muted">
                          {p.external_transaction_id || p.id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-on-surface tabular-nums">
                        {formatIDR(p.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded-full bg-surface-subtle border border-border px-2.5 py-0.5 text-xs font-medium">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-text-secondary">
                        {formatDateTimeID(p.paid_at || p.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {data.meta.total_pages > 1 ? (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-text-secondary">
              <span>
                Halaman {data.meta.page} dari {data.meta.total_pages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= data.meta.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
