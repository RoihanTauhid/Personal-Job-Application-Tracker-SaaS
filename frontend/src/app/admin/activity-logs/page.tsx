"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { useAdminActivityLogs } from "@/features/admin/hooks/use-admin";
import { formatDateTimeID, formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

const ACTION_LABELS: Record<string, string> = {
  update_user_status: "Ubah Status Pengguna",
  delete_user: "Hapus Akun Pengguna",
  create_plan: "Buat Paket Langganan",
  update_plan: "Perbarui Paket Langganan",
  update_plan_features: "Atur Fitur Paket",
  update_feature_status: "Ubah Status Fitur",
  update_subscription: "Perbarui Langganan",
  update_settings: "Ubah Pengaturan Sistem",
};

const FIELD_LABELS: Record<string, string> = {
  account_status: "Status Akun",
  suspended_reason: "Alasan Nonaktif",
  availability_status: "Status Fitur",
  is_visible: "Tampil di Menu",
  status: "Status",
  plan_id: "ID Paket",
  auto_renew: "Perpanjang Otomatis",
  price: "Harga",
  billing_period: "Periode",
  name: "Nama",
  description: "Deskripsi",
  max_active_applications: "Maks. Lamaran",
  max_cvs: "Maks. CV",
  ai_monthly_quota: "Kuota AI/bulan",
  is_active: "Aktif",
  email: "Email",
  role: "Role",
};

const IGNORED_FIELDS = new Set(["updated_at", "created_at", "id"]);

function toSnakeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

function safeParseRecord(raw: string | null): Record<string, unknown> | unknown[] | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown> | unknown[];
  } catch {
    return null;
  }
}

function normalizeObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    out[toSnakeKey(k)] = v;
  });
  return out;
}

function formatFieldValue(key: string, val: unknown): string {
  if (val === null || val === undefined || val === "") return "-";
  if (typeof val === "boolean") return val ? "Ya" : "Tidak";
  if (key === "price" && typeof val === "number") return formatIDR(val);
  if (key === "plan_id" && typeof val === "string") return val.slice(0, 8) + "…";
  return String(val);
}

function ChangeSummary({
  oldValues,
  newValues,
}: {
  oldValues: string | null;
  newValues: string | null;
}) {
  const parsedOld = safeParseRecord(oldValues);
  const parsedNew = safeParseRecord(newValues);

  if (Array.isArray(parsedNew)) {
    const enabledCount = parsedNew.filter(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        (item as { is_enabled?: boolean }).is_enabled
    ).length;
    return (
      <span className="text-xs text-on-surface">
        {enabledCount} fitur diaktifkan pada paket ({parsedNew.length} item diatur)
      </span>
    );
  }

  if (parsedNew && typeof parsedNew === "object" && !Array.isArray(parsedNew)) {
    const normNew = normalizeObject(parsedNew);
    const normOld =
      parsedOld && typeof parsedOld === "object" && !Array.isArray(parsedOld)
        ? normalizeObject(parsedOld)
        : {};

    const entries = Object.entries(normNew).filter(([key, nextVal]) => {
      if (IGNORED_FIELDS.has(key)) return false;
      if (key in normOld) {
        return JSON.stringify(normOld[key]) !== JSON.stringify(nextVal);
      }
      return true;
    });

    if (entries.length === 0) {
      return <span className="text-xs text-text-secondary">Tidak ada perubahan nilai</span>;
    }

    return (
      <ul className="flex flex-col gap-1 text-xs">
        {entries.map(([key, nextVal]) => {
          const label = FIELD_LABELS[key] ?? key;
          const prevVal = normOld[key];
          const hasPrev = key in normOld;
          return (
            <li key={key} className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-text-secondary">{label}:</span>
              {hasPrev ? (
                <>
                  <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-text-secondary line-through">
                    {formatFieldValue(key, prevVal)}
                  </span>
                  <span className="text-text-muted">→</span>
                </>
              ) : null}
              <span className="rounded bg-primary-soft px-1.5 py-0.5 font-medium text-primary">
                {formatFieldValue(key, nextVal)}
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  if (parsedOld && typeof parsedOld === "object" && !Array.isArray(parsedOld)) {
    const normOld = normalizeObject(parsedOld);
    const email = normOld.email ? String(normOld.email) : "";
    return (
      <span className="text-xs text-danger">
        Data dihapus{email ? ` (${email})` : ""}
      </span>
    );
  }

  return <span className="text-xs text-text-muted">-</span>;
}

export default function AdminActivityLogsPage() {
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useAdminActivityLogs({
    search: search || undefined,
    entity_type: entityFilter || undefined,
    page,
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Log Aktivitas Administrator
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Jejak audit setiap perubahan sensitif terhadap akun pengguna, paket,
          langganan, feature flags, dan pengaturan sistem.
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
              id="log-search"
              aria-label="Cari Aksi atau Email Admin"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari aksi atau email admin..."
              className="h-9 pl-9 text-xs sm:text-sm"
            />
          </div>
        </div>

        <div className="sm:w-48">
          <CustomSelect
            id="log-entity"
            ariaLabel="Filter Tipe Entitas"
            size="sm"
            align="right"
            placeholder="Tipe Entitas"
            value={entityFilter}
            options={[
              { value: "", label: "Semua Entitas" },
              { value: "user", label: "user" },
              { value: "plan", label: "plan" },
              { value: "plan_features", label: "plan_features" },
              { value: "feature_definition", label: "feature_definition" },
              { value: "subscription", label: "subscription" },
              { value: "system_settings", label: "system_settings" },
            ]}
            onChange={(val) => {
              setEntityFilter(val);
              setPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Memuat jejak audit administrator..." />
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
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Admin</th>
                  <th className="py-3 px-4">Aksi &amp; Entitas</th>
                  <th className="py-3 px-4">Perubahan</th>
                  <th className="py-3 px-4">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-sm text-text-secondary"
                    >
                      Belum ada catatan aktivitas admin.
                    </td>
                  </tr>
                ) : (
                  data.data.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-subtle/50 align-top">
                      <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">
                        {formatDateTimeID(log.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-on-surface text-xs">
                          {log.admin_name}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {log.admin_email}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-semibold text-on-surface block">
                          {ACTION_LABELS[log.action] ?? log.action}
                        </span>
                        <span className="font-mono text-[11px] text-text-muted">
                          {log.entity_type}
                          {log.entity_id ? ` · ${log.entity_id.slice(0, 12)}` : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <ChangeSummary
                          oldValues={log.old_values}
                          newValues={log.new_values}
                        />
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-text-secondary">
                        {log.ip_address || "-"}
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
