"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Search, ShieldBan, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useAdminUsers,
  useDeleteAdminUser,
  useUpdateAdminUserStatus,
} from "@/features/admin/hooks/use-admin";
import type { AdminUserRowDTO } from "@/features/admin/types/admin.types";
import { formatDateID } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [page, setPage] = useState(1);

  const [statusTarget, setStatusTarget] = useState<AdminUserRowDTO | null>(
    null
  );
  const [suspendReason, setSuspendReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRowDTO | null>(
    null
  );

  const { data, isLoading, isError, error, refetch } = useAdminUsers({
    search: search || undefined,
    role: roleFilter || undefined,
    status: statusFilter || undefined,
    plan_code: planFilter || undefined,
    page,
  });

  const updateStatusMutation = useUpdateAdminUserStatus();
  const deleteUserMutation = useDeleteAdminUser();

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const nextStatus =
      statusTarget.account_status === "active" ? "suspended" : "active";
    try {
      await updateStatusMutation.mutateAsync({
        id: statusTarget.id,
        account_status: nextStatus,
        suspended_reason:
          nextStatus === "suspended" ? suspendReason.trim() : undefined,
      });
      toast.success(
        nextStatus === "suspended"
          ? "Akun pengguna dinonaktifkan"
          : "Akun pengguna diaktifkan kembali"
      );
      setStatusTarget(null);
      setSuspendReason("");
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUserMutation.mutateAsync(deleteTarget.id);
      toast.success("Pengguna berhasil dihapus permanen");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Manajemen Pengguna
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Kelola akun pengguna, status akses, dan langganan tanpa mengakses isi
          dokumen CV atau catatan pribadi pengguna.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-surface p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted"
              aria-hidden="true"
            />
            <Input
              id="admin-user-search"
              aria-label="Cari Nama atau Email"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau email..."
              className="h-9 pl-9 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 lg:flex lg:items-center lg:gap-2">
          <div className="lg:w-32">
            <CustomSelect
              id="filter-role"
              ariaLabel="Filter Role"
              size="sm"
              align="left"
              placeholder="Role"
              value={roleFilter}
              options={[
                { value: "", label: "Semua Role" },
                { value: "user", label: "User" },
                { value: "admin", label: "Admin" },
              ]}
              onChange={(val) => {
                setRoleFilter(val);
                setPage(1);
              }}
            />
          </div>

          <div className="lg:w-36">
            <CustomSelect
              id="filter-status"
              ariaLabel="Filter Status Akun"
              size="sm"
              align="center"
              placeholder="Status"
              value={statusFilter}
              options={[
                { value: "", label: "Semua Status" },
                { value: "active", label: "Aktif" },
                { value: "suspended", label: "Suspended" },
              ]}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            />
          </div>

          <div className="lg:w-32">
            <CustomSelect
              id="filter-plan"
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
        <LoadingState label="Memuat daftar pengguna..." />
      ) : isError || !data ? (
        <ErrorState
          message={parseApiError(error).message}
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="rounded-xl border border-border bg-surface overflow-hidden shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-secondary">
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Paket</th>
                  <th className="py-3 px-4">Lamaran / CV</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Terdaftar</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-sm text-text-secondary"
                    >
                      Tidak ada pengguna yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  data.data.map((u) => (
                    <tr key={u.id} className="hover:bg-surface-subtle/50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-on-surface">
                          {u.full_name}
                        </p>
                        <p className="text-xs text-text-secondary">{u.email}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            u.role === "admin"
                              ? "inline-flex rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary"
                              : "inline-flex rounded-full bg-surface-subtle border border-border px-2.5 py-0.5 text-xs text-text-secondary"
                          }
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-medium text-on-surface">
                          {u.plan_name}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-text-secondary tabular-nums">
                        {u.applications_count} / {u.cvs_count}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            u.account_status === "active"
                              ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                              : "inline-flex rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-medium text-danger"
                          }
                        >
                          {u.account_status === "active"
                            ? "Aktif"
                            : "Suspended"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-text-secondary">
                        {formatDateID(u.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/users/${u.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium text-on-surface hover:bg-surface-subtle"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Detail
                          </Link>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setStatusTarget(u);
                              setSuspendReason(u.suspended_reason || "");
                            }}
                            title={
                              u.account_status === "active"
                                ? "Suspend akun"
                                : "Aktifkan akun"
                            }
                          >
                            {u.account_status === "active" ? (
                              <ShieldBan
                                className="h-3.5 w-3.5 text-amber-700"
                                aria-hidden="true"
                              />
                            ) : (
                              <ShieldCheck
                                className="h-3.5 w-3.5 text-emerald-700"
                                aria-hidden="true"
                              />
                            )}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setDeleteTarget(u)}
                            title="Hapus akun permanen"
                          >
                            <Trash2
                              className="h-3.5 w-3.5 text-danger"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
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
                Halaman {data.meta.page} dari {data.meta.total_pages} (Total{" "}
                {data.meta.total} pengguna)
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

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => {
          setStatusTarget(null);
          setSuspendReason("");
        }}
        onConfirm={handleToggleStatus}
        isLoading={updateStatusMutation.isPending}
        variant="warning"
        title={
          statusTarget?.account_status === "active"
            ? "Nonaktifkan Akun Pengguna?"
            : "Aktifkan Kembali Akun?"
        }
        description={
          statusTarget?.account_status === "active"
            ? `Pengguna ${statusTarget?.email} akan dicabut sesinya dan tidak dapat login selama berstatus suspended.`
            : `Pengguna ${statusTarget?.email} akan dapat login dan mengakses ruang kerjanya kembali.`
        }
        confirmLabel={
          statusTarget?.account_status === "active"
            ? "Suspend Akun"
            : "Aktifkan Akun"
        }
      >
        {statusTarget?.account_status === "active" ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="suspend-reason" className="text-xs">
              Alasan (Opsional)
            </Label>
            <Input
              id="suspend-reason"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Contoh: Aktivitas mencurigakan / permintaan user"
            />
          </div>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteUser}
        isLoading={deleteUserMutation.isPending}
        variant="danger"
        title="Hapus Pengguna Permanen?"
        description={`Tindakan ini akan menghapus akun ${deleteTarget?.email} beserta seluruh data lamaran, CV, dan riwayatnya secara permanen.`}
        confirmLabel="Hapus Permanen"
      />
    </div>
  );
}
