"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  APPLICATION_STATUSES,
  getEmploymentTypeLabel,
  getStatusLabel,
  getWorkLocationLabel,
  STATUS_DOT_CLASSES,
  type ApplicationStatus,
} from "@/lib/constants/enums";
import { parseApiError } from "@/lib/api/api-error";
import { cn } from "@/lib/utils/cn";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/utils/format";
import {
  useApplication,
  useApplicationHistory,
  useSoftDeleteApplication,
  useUpdateApplication,
} from "../hooks/use-applications";

export function ApplicationDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { data: app, isLoading, isError, error, refetch } = useApplication(id);
  const { data: history } = useApplicationHistory(id);
  const updateMutation = useUpdateApplication(id);
  const deleteMutation = useSoftDeleteApplication();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [appliedDateInput, setAppliedDateInput] = useState(
    new Date().toISOString().slice(0, 10)
  );

  if (isLoading) {
    return <LoadingState label="Memuat detail lamaran..." />;
  }

  if (isError || !app) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => refetch()}
      />
    );
  }

  const handleStatusChange = async (nextStatus: string) => {
    if (nextStatus === app.status) return;
    if (nextStatus !== "Wishlist" && !app.applied_at) {
      setPendingStatus(nextStatus);
      return;
    }

    try {
      await updateMutation.mutateAsync({ status: nextStatus });
      toast.success(`Status diperbarui menjadi ${getStatusLabel(nextStatus)}`);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleConfirmAppliedDate = async () => {
    if (!pendingStatus || !appliedDateInput) return;
    try {
      await updateMutation.mutateAsync({
        status: pendingStatus,
        applied_at: appliedDateInput,
      });
      toast.success(`Status diperbarui menjadi ${getStatusLabel(pendingStatus)}`);
      setPendingStatus(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const handleMoveToTrash = async () => {
    try {
      await deleteMutation.mutateAsync(app.id);
      toast.success("Lamaran dipindahkan ke Trash");
      router.push("/applications");
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      <div>
        <Link
          href="/applications"
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-on-surface transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Lamaran
        </Link>
      </div>

      {/* Title + Action Bar */}
      <section className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">
              {app.job_position}
            </h1>
            <StatusBadge status={app.status} />
          </div>
          <p className="text-sm text-text-secondary">
            {app.company_name}
            {app.location ? ` · ${app.location}` : ""}
            {app.work_location
              ? ` (${getWorkLocationLabel(app.work_location)})`
              : ""}
            {app.applied_at
              ? ` · Melamar ${formatDisplayDate(app.applied_at)}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-auto min-w-[180px]">
            <CustomSelect
              ariaLabel="Ubah status"
              align="left"
              prefixLabel="Status: "
              value={app.status}
              disabled={updateMutation.isPending}
              options={APPLICATION_STATUSES.map((status) => ({
                value: status,
                label: getStatusLabel(status),
                dotClass: STATUS_DOT_CLASSES[status as ApplicationStatus],
              }))}
              onChange={(val) => void handleStatusChange(val)}
              className="bg-secondary-soft text-on-secondary-soft font-medium"
            />
          </div>

          <Link
            href={`/applications/${app.id}/edit`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-on-surface hover:bg-surface-subtle transition-colors"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Ubah
          </Link>

          <Button
            type="button"
            variant="destructiveSoft"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Hapus
          </Button>
        </div>
      </section>

      {/* Main Info (8 cols) + Status Timeline (4 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
            <h2 className="text-base font-semibold text-on-surface mb-4">
              Detail Lamaran
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Perusahaan
                </dt>
                <dd className="mt-1 text-sm text-on-surface">
                  {app.company_name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Posisi Pekerjaan
                </dt>
                <dd className="mt-1 text-sm text-on-surface">
                  {app.job_position}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Tanggal Melamar
                </dt>
                <dd className="mt-1 font-mono text-xs text-on-surface tabular-nums">
                  {formatDisplayDate(app.applied_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Gaji
                </dt>
                <dd className="mt-1 font-mono text-xs text-on-surface tabular-nums">
                  {app.salary || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Lokasi
                </dt>
                <dd className="mt-1 text-sm text-on-surface">
                  {app.location || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Lokasi Kerja &amp; Tipe
                </dt>
                <dd className="mt-1 text-sm text-on-surface">
                  {[
                    app.work_location
                      ? getWorkLocationLabel(app.work_location)
                      : null,
                    app.employment_type
                      ? getEmploymentTypeLabel(app.employment_type)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  Tempat Melamar / URL Lowongan
                </dt>
                <dd className="mt-1">
                  {app.job_url ? (
                    /^https?:\/\//i.test(app.job_url) ? (
                      <a
                        href={app.job_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                      >
                        <span>{app.job_url}</span>
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <span className="text-sm text-on-surface break-words">
                        {app.job_url}
                      </span>
                    )
                  ) : (
                    <span className="text-sm text-text-secondary">—</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-secondary">
                  CV yang Digunakan
                </dt>
                <dd className="mt-1">
                  {app.cv_id ? (
                    <Link
                      href="/cvs"
                      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                    >
                      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{app.cv_name_snapshot || "CV Tertaut"}</span>
                    </Link>
                  ) : app.cv_name_snapshot ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
                      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{app.cv_name_snapshot} (Dihapus)</span>
                    </span>
                  ) : (
                    <span className="text-sm text-text-secondary">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-5">
            <div>
              <h2 className="text-base font-semibold text-on-surface mb-2">
                Deskripsi Pekerjaan
              </h2>
              <p className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
                {app.job_description || "Belum ada deskripsi pekerjaan."}
              </p>
            </div>

            <div className="border-t border-border pt-5">
              <h2 className="text-base font-semibold text-on-surface mb-2">
                Kualifikasi
              </h2>
              <p className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
                {app.qualifications || "Belum ada kualifikasi ditambahkan."}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-on-surface">
                Catatan Pribadi
              </h2>
              <span className="text-xs font-medium text-text-secondary">
                Privat
              </span>
            </div>
            <p className="rounded-lg border border-border bg-surface-subtle p-4 text-sm text-on-surface whitespace-pre-wrap leading-relaxed">
              {app.personal_notes || "Belum ada catatan pribadi."}
            </p>
          </div>
        </div>

        {/* Status Timeline */}
        <aside className="lg:col-span-4 rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold text-on-surface">
              Status Timeline
            </h2>
            <p className="text-xs text-text-secondary">
              Riwayat lengkap perubahan status lamaran
            </p>
          </div>

          {history && history.length > 0 ? (
            <ol className="flex flex-col gap-5 border-l-2 border-border pl-4 ml-1.5">
              {history.map((item) => {
                const dotColor =
                  STATUS_DOT_CLASSES[item.new_status as ApplicationStatus] ??
                  "bg-primary";
                return (
                  <li key={item.id} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-surface",
                        dotColor
                      )}
                    />
                    <p className="text-sm font-medium text-on-surface">
                      {item.previous_status
                        ? `${getStatusLabel(item.previous_status)} → ${getStatusLabel(item.new_status)}`
                        : `Dibuat sebagai ${getStatusLabel(item.new_status)}`}
                    </p>
                    <p className="mt-1 font-mono text-xs text-text-secondary tabular-nums">
                      {formatDisplayDateTime(item.changed_at)}
                    </p>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-text-secondary">
              Belum ada riwayat perubahan status.
            </p>
          )}
        </aside>
      </section>

      {/* Dialog tanggal melamar saat Wishlist -> non-Wishlist */}
      <Dialog
        open={Boolean(pendingStatus)}
        onClose={() => setPendingStatus(null)}
        title="Tanggal Melamar Diperlukan"
        maxWidthClassName="max-w-md"
      >
        <div className="p-6 flex flex-col gap-4">
          <p className="text-sm text-text-secondary">
            Mengubah status lamaran ke{" "}
            <strong className="text-on-surface">
              {getStatusLabel(pendingStatus)}
            </strong>{" "}
            membutuhkan tanggal melamar.
          </p>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="prompt-applied-date">Tanggal Melamar *</Label>
            <Input
              id="prompt-applied-date"
              type="date"
              value={appliedDateInput}
              onChange={(e) => setAppliedDateInput(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingStatus(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={!appliedDateInput || updateMutation.isPending}
              onClick={handleConfirmAppliedDate}
            >
              {updateMutation.isPending ? "Memperbarui..." : "Simpan Status"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Dialog konfirmasi hapus ke Trash */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleMoveToTrash}
        title="Pindahkan ke Trash?"
        description={`"${app.company_name} — ${app.job_position}" akan dipindahkan ke Trash selama 30 hari sebelum dihapus permanen.`}
        confirmLabel="Pindahkan ke Trash"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
