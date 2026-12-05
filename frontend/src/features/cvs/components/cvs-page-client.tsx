"use client";

import { useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { parseApiError } from "@/lib/api/api-error";
import { useCvs, useDeleteCv } from "../hooks/use-cvs";
import type { CVItem } from "../types/cv.types";
import { CvCard } from "./cv-card";
import { CvUploadCard } from "./cv-upload-card";

export function CvsPageClient() {
  const { data: cvs, isLoading, isError, error, refetch } = useCvs();
  const deleteMutation = useDeleteCv();

  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CVItem | null>(null);

  const filteredCvs = useMemo(() => {
    if (!cvs) return [];
    const q = search.trim().toLowerCase();
    if (!q) return cvs;
    return cvs.filter(
      (cv) =>
        cv.label.toLowerCase().includes(q) ||
        cv.original_filename.toLowerCase().includes(q)
    );
  }, [cvs, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(
        "CV dihapus. Lamaran terkait tetap menyimpan catatan nama CV."
      );
      setDeleteTarget(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            CV Saya
          </h1>
          <p className="mt-1 text-sm text-on-surface-subtle">
            Unggah dan kelola berbagai versi CV Anda untuk ditautkan langsung
            ke setiap lamaran pekerjaan.
          </p>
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari label atau nama file CV..."
            className="pl-9"
          />
        </div>
      </section>

      <CvUploadCard />

      {isLoading ? (
        <LoadingState label="Memuat daftar CV..." />
      ) : isError ? (
        <ErrorState
          message={parseApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : filteredCvs.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={search ? "Tidak ada CV yang cocok" : "Belum ada CV tersimpan"}
          description={
            search
              ? "Coba kata kunci lain untuk menemukan CV Anda."
              : "Unggah CV pertama Anda di atas agar dapat ditautkan ke lamaran."
          }
        />
      ) : (
        <section
          aria-label="Daftar CV Tersimpan"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {filteredCvs.map((cv) => (
            <CvCard key={cv.id} cv={cv} onDelete={setDeleteTarget} />
          ))}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus CV?"
        description={
          deleteTarget
            ? `Yakin ingin menghapus "${deleteTarget.label}"? Lamaran yang pernah menggunakannya akan tetap menyimpan catatan nama CV, namun file tidak lagi dapat diunduh.`
            : ""
        }
        confirmLabel="Hapus CV"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
