"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useAdminPlans,
  useAdminSubscriptions,
  useUpdateAdminSubscription,
} from "@/features/admin/hooks/use-admin";
import type { AdminSubscriptionRowDTO } from "@/features/admin/types/admin.types";
import { formatDateID, formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminSubscriptionsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState<AdminSubscriptionRowDTO | null>(null);
  const [editStatus, setEditStatus] = useState("Active");
  const [editPlanId, setEditPlanId] = useState("");
  const [editAutoRenew, setEditAutoRenew] = useState(false);

  const { data, isLoading, isError, error, refetch } = useAdminSubscriptions({
    search: search || undefined,
    status: statusFilter || undefined,
    plan_code: planFilter || undefined,
    page,
  });
  const { data: plans } = useAdminPlans();
  const updateMutation = useUpdateAdminSubscription();

  const openEdit = (sub: AdminSubscriptionRowDTO) => {
    setEditing(sub);
    setEditStatus(sub.status);
    setEditPlanId(sub.plan_id);
    setEditAutoRenew(sub.auto_renew);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await updateMutation.mutateAsync({
        id: editing.id,
        status: editStatus,
        plan_id: editPlanId || undefined,
        auto_renew: editAutoRenew,
      });
      toast.success("Langganan pengguna diperbarui");
      setEditing(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Manajemen Langganan
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Pantau langganan aktif, kedaluwarsa, perpanjangan otomatis, serta
          lakukan penyesuaian paket manual oleh administrator.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted"
              aria-hidden="true"
            />
            <Input
              id="sub-search"
              aria-label="Cari Pengguna"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau email pengguna..."
              className="h-9 pl-9 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 lg:flex lg:items-center lg:gap-2">
          <div className="lg:w-40">
            <CustomSelect
              id="sub-status"
              ariaLabel="Filter Status Langganan"
              size="sm"
              align="left"
              placeholder="Status"
              value={statusFilter}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Active", label: "Active" },
                { value: "Pending", label: "Pending" },
                { value: "Expired", label: "Expired" },
                { value: "Cancelled", label: "Cancelled" },
                { value: "Past Due", label: "Past Due" },
              ]}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            />
          </div>

          <div className="lg:w-36">
            <CustomSelect
              id="sub-plan"
              ariaLabel="Filter Paket"
              size="sm"
              align="right"
              placeholder="Paket"
              value={planFilter}
              options={[
                { value: "", label: "Semua Paket" },
                { value: "free", label: "Free" },
                { value: "pro", label: "Pro" },
              ]}
              onChange={(val) => {
                setPlanFilter(val);
                setPage(1);
              }}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Memuat data langganan..." />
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
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Mulai / Berakhir</th>
                  <th className="py-3 px-4">Auto Renew</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-sm text-text-secondary"
                    >
                      Belum ada data langganan yang cocok.
                    </td>
                  </tr>
                ) : (
                  data.data.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-subtle/50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-on-surface">
                          {row.user_name}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {row.user_email}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-on-surface">
                          {row.plan_name}
                        </p>
                        <p className="font-mono text-xs text-text-secondary">
                          {formatIDR(row.price)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="rounded-full bg-surface-subtle border border-border px-2.5 py-0.5 text-xs font-medium">
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-text-secondary">
                        <p>{formatDateID(row.started_at)}</p>
                        <p>s/d {formatDateID(row.expires_at)}</p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {row.auto_renew ? "Ya" : "Tidak"}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(row)}
                        >
                          Ubah
                        </Button>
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

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        maxWidthClassName="max-w-md"
      >
        <form onSubmit={handleSave} className="p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-on-surface">
            Ubah Langganan Pengguna
          </h2>
          <p className="text-xs text-text-secondary">{editing?.user_email}</p>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-sub-plan">Paket</Label>
            <CustomSelect
              id="edit-sub-plan"
              ariaLabel="Paket Langganan"
              value={editPlanId}
              options={(plans ?? []).map((p) => ({
                value: p.id,
                label: `${p.name} (${formatIDR(p.price)})`,
              }))}
              onChange={setEditPlanId}
              menuClassName="w-full"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-sub-status">Status</Label>
            <CustomSelect
              id="edit-sub-status"
              ariaLabel="Status Langganan"
              value={editStatus}
              options={[
                { value: "Active", label: "Active" },
                { value: "Pending", label: "Pending" },
                { value: "Expired", label: "Expired" },
                { value: "Cancelled", label: "Cancelled" },
                { value: "Past Due", label: "Past Due" },
              ]}
              onChange={setEditStatus}
              menuClassName="w-full"
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={editAutoRenew}
              onChange={(e) => setEditAutoRenew(e.target.checked)}
            />
            <span>Perpanjangan otomatis (auto renew)</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
