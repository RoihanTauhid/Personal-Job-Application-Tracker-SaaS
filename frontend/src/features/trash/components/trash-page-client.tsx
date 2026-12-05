"use client";

import { useState } from "react";
import { Clock, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { parseApiError } from "@/lib/api/api-error";
import { cn } from "@/lib/utils/cn";
import { formatDisplayDate } from "@/lib/utils/format";
import {
  usePermanentDeleteApplication,
  useRestoreApplication,
  useTrash,
} from "../hooks/use-trash";
import type { TrashApplicationItem } from "../types/trash.types";

function getRemainingDays(permanentDeleteAt: string): number {
  const target = new Date(permanentDeleteAt).getTime();
  const diff = target - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function TrashPageClient() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [permDeleteTarget, setPermDeleteTarget] =
    useState<TrashApplicationItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useTrash({
    page,
    limit: 10,
    search: search.trim() || undefined,
  });

  const restoreMutation = useRestoreApplication();
  const permanentDeleteMutation = usePermanentDeleteApplication();

  const handleRestore = async (item: TrashApplicationItem) => {
    try {
      await restoreMutation.mutateAsync(item.id);
      toast.success(
        `"${item.company_name} — ${item.job_position}" berhasil dipulihkan ke Daftar Lamaran.`
      );
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!permDeleteTarget) return;
    try {
      await permanentDeleteMutation.mutateAsync(permDeleteTarget.id);
      toast.success("Lamaran dihapus secara permanen.");
      setPermDeleteTarget(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Trash
          </h1>
        </div>

        <div className="relative w-full sm:w-64">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          >
            <Search className="h-4 w-4" />
          </span>
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari di Trash..."
            className="pl-9"
          />
        </div>
      </section>

      {/* Retention Notice */}
      <div className="flex items-center gap-3 rounded-lg border border-border bg-warning-soft px-4 py-3 text-on-warning-soft">
        <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-xs sm:text-sm">
          Item di Trash akan dihapus permanen secara otomatis setelah 30 hari.
          Pulihkan lamaran untuk mengembalikannya ke daftar aktif Anda.
        </p>
      </div>

      {isLoading ? (
        <LoadingState label="Memuat data Trash..." />
      ) : isError ? (
        <ErrorState
          message={parseApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title="Trash kosong"
          description={
            search
              ? "Tidak ada lamaran terhapus yang cocok dengan pencarian Anda."
              : "Belum ada lamaran yang dihapus saat ini."
          }
        />
      ) : (
        <section className="rounded-lg border border-border bg-surface shadow-[0_1px_2px_rgba(23,32,51,0.04)] overflow-hidden">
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
                    Tanggal Dihapus
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-text-secondary">
                    Sisa Masa Penyimpanan
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.map((item) => {
                  const daysLeft = getRemainingDays(item.permanent_delete_at);
                  const urgent = daysLeft <= 5;

                  return (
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
                        {formatDisplayDate(item.deleted_at)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
                            urgent
                              ? "bg-danger-soft text-on-danger-soft"
                              : "bg-neutral-soft text-on-neutral-soft"
                          )}
                        >
                          {daysLeft} hari lagi
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={restoreMutation.isPending}
                            onClick={() => handleRestore(item)}
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Pulihkan
                          </Button>
                          <Button
                            type="button"
                            variant="destructiveSoft"
                            size="sm"
                            onClick={() => setPermDeleteTarget(item)}
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Hapus Permanen
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-border">
            {data.data.map((item) => {
              const daysLeft = getRemainingDays(item.permanent_delete_at);
              const urgent = daysLeft <= 5;
              return (
                <div key={item.id} className="p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {item.job_position}
                      </p>
                      <p className="text-xs text-text-secondary truncate mt-0.5">
                        {item.company_name} · Dihapus{" "}
                        {formatDisplayDate(item.deleted_at)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
                        urgent
                          ? "bg-danger-soft text-on-danger-soft"
                          : "bg-neutral-soft text-on-neutral-soft"
                      )}
                    >
                      {daysLeft} hr lagi
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      disabled={restoreMutation.isPending}
                      onClick={() => handleRestore(item)}
                    >
                      Pulihkan
                    </Button>
                    <Button
                      type="button"
                      variant="destructiveSoft"
                      size="sm"
                      className="flex-1"
                      onClick={() => setPermDeleteTarget(item)}
                    >
                      Hapus Permanen
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {data.meta.total_pages > 1 ? (
            <div className="flex items-center justify-between border-t border-border bg-surface-subtle px-4 py-3">
              <span className="text-xs text-text-secondary">
                Halaman {data.meta.page} dari {data.meta.total_pages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={data.meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={data.meta.page >= data.meta.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(permDeleteTarget)}
        onClose={() => setPermDeleteTarget(null)}
        onConfirm={handleConfirmPermanentDelete}
        variant="warning"
        title="Hapus Lamaran Secara Permanen?"
        description={
          permDeleteTarget
            ? `Hapus permanen "${permDeleteTarget.company_name} — ${permDeleteTarget.job_position}"? Tindakan ini tidak dapat dibatalkan. Seluruh riwayat status dan catatan akan terhapus, sedangkan file CV Anda tetap aman.`
            : ""
        }
        confirmLabel="Hapus Permanen"
        isLoading={permanentDeleteMutation.isPending}
      />
    </div>
  );
}
