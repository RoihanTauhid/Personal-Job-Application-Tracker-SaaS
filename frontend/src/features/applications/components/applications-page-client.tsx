"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Plus, SearchX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { parseApiError } from "@/lib/api/api-error";
import {
  useApplications,
  useSoftDeleteApplication,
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

  const { data, isLoading, isError, error, refetch } =
    useApplications(filters);
  const deleteMutation = useSoftDeleteApplication();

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
          onPageChange={(page) => updateUrlParams({ page })}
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
    </div>
  );
}
