"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Plus, SearchX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { parseApiError } from "@/lib/api/api-error";
import { getStatusLabel } from "@/lib/constants/enums";
import {
  useApplications,
  useSoftDeleteApplication,
  useUpdateApplicationStatus,
} from "../hooks/use-applications";
import type {
  ApplicationFilters,
  ApplicationListItem,
} from "../types/application.types";
import { useCvs } from "@/features/cvs/hooks/use-cvs";
import { ApplicationFiltersBar } from "./application-filters";
import { ApplicationFormModal } from "./application-form-modal";
import { ApplicationTable } from "./application-table";

export function ApplicationsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: cvs = [] } = useCvs();

  const filters: ApplicationFilters = useMemo(() => {
    const pageRaw = Number(searchParams.get("page") || "1");
    const limitRaw = Number(searchParams.get("limit") || "10");
    return {
      page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
      limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : 10,
      search: searchParams.get("search") || undefined,
      status: searchParams.get("status") || undefined,
      work_location: searchParams.get("work_location") || undefined,
      employment_type: searchParams.get("employment_type") || undefined,
    };
  }, [searchParams]);

  const [modalOpen, setModalOpen] = useState(
    () => searchParams.get("action") === "new"
  );
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApplicationListItem | null>(
    null
  );
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    item: ApplicationListItem;
    nextStatus: string;
  } | null>(null);
  const [appliedDateInput, setAppliedDateInput] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const { data, isLoading, isError, error, refetch } =
    useApplications(filters);
  const deleteMutation = useSoftDeleteApplication();
  const statusMutation = useUpdateApplicationStatus();

  const updateUrlParams = useCallback(
    (patch: Partial<ApplicationFilters>) => {
      const next = { ...filters, ...patch };
      const params = new URLSearchParams();
      if (next.page > 1) params.set("page", String(next.page));
      if (next.limit !== 10) params.set("limit", String(next.limit));
      if (next.search) params.set("search", next.search);
      if (next.status) params.set("status", next.status);
      if (next.work_location) params.set("work_location", next.work_location);
      if (next.employment_type)
        params.set("employment_type", next.employment_type);

      const qs = params.toString();
      router.replace(qs ? `/applications?${qs}` : "/applications");
    },
    [filters, router]
  );

  const handleResetFilters = useCallback(() => {
    router.replace("/applications");
  }, [router]);

  const handleOpenAdd = () => {
    setEditId(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (id: string) => {
    setEditId(id);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success("Lamaran dipindahkan ke Trash");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleStatusChange = async (
    item: ApplicationListItem,
    nextStatus: string
  ) => {
    if (nextStatus === item.status) return;
    if (nextStatus !== "Wishlist" && !item.applied_at) {
      setAppliedDateInput(new Date().toISOString().slice(0, 10));
      setPendingStatusChange({ item, nextStatus });
      return;
    }

    try {
      await statusMutation.mutateAsync({
        id: item.id,
        payload: { status: nextStatus },
      });
      toast.success(
        `Status ${item.company_name} diubah ke ${getStatusLabel(nextStatus)}`
      );
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleConfirmAppliedDate = async () => {
    if (!pendingStatusChange || !appliedDateInput) return;
    try {
      await statusMutation.mutateAsync({
        id: pendingStatusChange.item.id,
        payload: {
          status: pendingStatusChange.nextStatus,
          applied_at: appliedDateInput,
        },
      });
      toast.success(
        `Status ${pendingStatusChange.item.company_name} diubah ke ${getStatusLabel(
          pendingStatusChange.nextStatus
        )}`
      );
      setPendingStatusChange(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const hasActiveFilter = Boolean(
    filters.search ||
      filters.status ||
      filters.work_location ||
      filters.employment_type
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Daftar Lamaran
          </h1>
          <p className="mt-1 text-sm text-on-surface-subtle">
            Kelola seluruh lamaran pekerjaan Anda, filter berdasarkan tahap atau
            pengaturan kerja, dan simpan catatan pribadi secara rapi.
          </p>
        </div>

        <Button type="button" onClick={handleOpenAdd} className="shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Lamaran
        </Button>
      </section>

      <ApplicationFiltersBar
        filters={filters}
        onChange={updateUrlParams}
        onReset={handleResetFilters}
      />

      {isLoading ? (
        <LoadingState label="Memuat daftar lamaran..." />
      ) : isError ? (
        <ErrorState
          message={parseApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : !data || data.data.length === 0 ? (
        hasActiveFilter ? (
          <EmptyState
            icon={SearchX}
            title="Tidak ada lamaran yang cocok"
            description="Coba ubah kata kunci pencarian atau reset filter yang sedang aktif."
            action={
              <Button type="button" variant="outline" onClick={handleResetFilters}>
                Reset Filter
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Briefcase}
            title="Belum ada lamaran kerja"
            description="Mulai catat perjalanan pencarian kerja Anda dengan menambahkan lamaran pertama atau wishlist."
            action={
              <Button type="button" onClick={handleOpenAdd}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Lamaran
              </Button>
            }
          />
        )
      ) : (
        <ApplicationTable
          items={data.data}
          meta={data.meta}
          updatingId={
            statusMutation.isPending ? statusMutation.variables?.id : null
          }
          onPageChange={(page) => updateUrlParams({ page })}
          onStatusChange={(item, nextStatus) =>
            void handleStatusChange(item, nextStatus)
          }
          onEdit={handleOpenEdit}
          onDelete={(item) => setDeleteTarget(item)}
        />
      )}

      <ApplicationFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditId(null);
        }}
        editId={editId}
        cvs={cvs}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Pindahkan ke Trash?"
        description={
          deleteTarget
            ? `"${deleteTarget.company_name} — ${deleteTarget.job_position}" akan dipindahkan ke Trash dan disimpan selama 30 hari sebelum dihapus permanen.`
            : ""
        }
        confirmLabel="Pindahkan ke Trash"
        isLoading={deleteMutation.isPending}
      />

      <Dialog
        open={Boolean(pendingStatusChange)}
        onClose={() => setPendingStatusChange(null)}
        maxWidthClassName="max-w-sm"
      >
        <div className="p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-base font-bold text-on-surface">
              Masukkan Tanggal Melamar
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Status selain Disimpan memerlukan tanggal melamar untuk{" "}
              <strong className="font-medium text-on-surface">
                {pendingStatusChange?.item.company_name}
              </strong>
              .
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inline-applied-date">Tanggal Melamar</Label>
            <Input
              id="inline-applied-date"
              type="date"
              value={appliedDateInput}
              onChange={(e) => setAppliedDateInput(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPendingStatusChange(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!appliedDateInput || statusMutation.isPending}
              onClick={() => void handleConfirmAppliedDate()}
            >
              {statusMutation.isPending ? "Menyimpan..." : "Simpan Status"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
