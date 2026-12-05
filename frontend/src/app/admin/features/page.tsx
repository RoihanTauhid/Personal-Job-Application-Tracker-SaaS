"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { CustomSelect } from "@/components/ui/custom-select";
import {
  useAdminFeatures,
  useUpdateAdminFeature,
} from "@/features/admin/hooks/use-admin";
import type { AdminFeatureDTO } from "@/features/admin/types/admin.types";
import { formatDateTimeID } from "@/features/admin/utils/admin-format";
import type { FeatureAvailabilityStatus } from "@/features/saas/types/saas.types";
import { parseApiError } from "@/lib/api/api-error";

const STATUS_OPTIONS: FeatureAvailabilityStatus[] = [
  "Active",
  "Under Development",
  "Coming Soon",
  "Disabled",
];

function getStatusBadgeClass(status: FeatureAvailabilityStatus): string {
  switch (status) {
    case "Active":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Under Development":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "Coming Soon":
      return "bg-primary-soft text-primary border-primary/20";
    default:
      return "bg-neutral-soft text-on-neutral-soft border-border";
  }
}

export default function AdminFeaturesPage() {
  const { data: features, isLoading, isError, error, refetch } =
    useAdminFeatures();
  const updateFeatureMutation = useUpdateAdminFeature();
  const [savingCode, setSavingCode] = useState<string | null>(null);

  const handleStatusChange = async (
    feat: AdminFeatureDTO,
    nextStatus: FeatureAvailabilityStatus
  ) => {
    setSavingCode(feat.code);
    try {
      await updateFeatureMutation.mutateAsync({
        code: feat.code,
        availability_status: nextStatus,
        is_visible: feat.is_visible,
      });
      toast.success(`Status "${feat.name}" diubah ke ${nextStatus}`);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setSavingCode(null);
    }
  };

  const handleVisibilityToggle = async (feat: AdminFeatureDTO) => {
    setSavingCode(feat.code);
    try {
      await updateFeatureMutation.mutateAsync({
        code: feat.code,
        availability_status: feat.availability_status,
        is_visible: !feat.is_visible,
      });
      toast.success(
        !feat.is_visible
          ? `"${feat.name}" ditampilkan ke menu user`
          : `"${feat.name}" disembunyikan dari menu user`
      );
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setSavingCode(null);
    }
  };

  if (isLoading) {
    return <LoadingState label="Memuat daftar fitur & feature flags..." />;
  }

  if (isError || !features) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Manajemen Fitur (Feature Flags)
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Kontrol ketersediaan setiap fitur di seluruh aplikasi secara dinamis.
          Fitur bertanda &ldquo;Under Development&rdquo; atau &ldquo;Coming Soon&rdquo; tetap
          terlihat sebagai roadmap yang jujur dan diblokir di backend.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
        <div className="overflow-x-auto md:overflow-visible pb-32 md:pb-0">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-secondary">
                <th className="py-3 px-4">Fitur</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Paket</th>
                <th className="py-3 px-4">Status Ketersediaan</th>
                <th className="py-3 px-4">Tampil di Menu</th>
                <th className="py-3 px-4">Diperbarui</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {features.map((feat) => {
                const busy = savingCode === feat.code;
                return (
                  <tr key={feat.id} className="hover:bg-surface-subtle/50">
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-on-surface">
                        {feat.name}
                      </p>
                      <p className="font-mono text-xs text-text-muted">
                        {feat.code}
                      </p>
                      {feat.description ? (
                        <p className="mt-1 text-xs text-text-secondary line-clamp-2">
                          {feat.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-4 text-xs capitalize text-text-secondary">
                      {feat.category}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {feat.allowed_plans.length === 0 ? (
                          <span className="text-xs text-text-muted">-</span>
                        ) : (
                          feat.allowed_plans.map((p) => (
                            <span
                              key={p}
                              className="rounded bg-surface-subtle border border-border px-2 py-0.5 text-xs font-medium uppercase text-on-surface"
                            >
                              {p}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 min-w-[180px]">
                      <CustomSelect
                        ariaLabel={`Status fitur ${feat.name}`}
                        size="sm"
                        align="left"
                        value={feat.availability_status}
                        disabled={busy}
                        options={STATUS_OPTIONS.map((opt) => ({
                          value: opt,
                          label: opt,
                        }))}
                        onChange={(val) =>
                          void handleStatusChange(
                            feat,
                            val as FeatureAvailabilityStatus
                          )
                        }
                        className={getStatusBadgeClass(feat.availability_status)}
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={feat.is_visible}
                          disabled={busy}
                          onChange={() => void handleVisibilityToggle(feat)}
                        />
                        <span>{feat.is_visible ? "Terlihat" : "Tersembunyi"}</span>
                      </label>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-text-secondary">
                      {formatDateTimeID(feat.updated_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
