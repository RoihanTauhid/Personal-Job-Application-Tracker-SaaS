"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import {
  useAdminUserDetail,
  useUpdateAdminUserStatus,
} from "@/features/admin/hooks/use-admin";
import { formatDateTimeID, formatIDR } from "@/features/admin/utils/admin-format";
import { parseApiError } from "@/lib/api/api-error";

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params?.id || "";

  const { data, isLoading, isError, error, refetch } =
    useAdminUserDetail(userId);
  const updateStatusMutation = useUpdateAdminUserStatus();

  if (isLoading) {
    return <LoadingState label="Memuat detail pengguna..." />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  const toggleStatus = async () => {
    const next = data.account_status === "active" ? "suspended" : "active";
    try {
      await updateStatusMutation.mutateAsync({
        id: data.id,
        account_status: next,
        suspended_reason:
          next === "suspended" ? "Dinonaktifkan melalui detail admin" : undefined,
      });
      toast.success("Status akun diperbarui");
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Daftar Pengguna
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-on-surface">
            {data.full_name}
          </h1>
          <p className="text-sm text-text-secondary">
            {data.email} • Role: {data.role}
          </p>
        </div>

        <Button
          type="button"
          variant={data.account_status === "active" ? "outline" : "default"}
          disabled={updateStatusMutation.isPending}
          onClick={toggleStatus}
        >
          {data.account_status === "active"
            ? "Suspend Pengguna"
            : "Aktifkan Kembali"}
        </Button>
      </div>

      {/* Metadata & Aggregate Stats (No Private Content) */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-text-secondary">Status Akun</p>
          <p className="mt-1 font-semibold text-on-surface capitalize">
            {data.account_status}
          </p>
          {data.suspended_reason ? (
            <p className="mt-1 text-xs text-danger">{data.suspended_reason}</p>
          ) : null}
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-text-secondary">Lamaran Aktif</p>
          <p className="mt-1 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {data.active_applications_count}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-text-secondary">Lamaran di Trash</p>
          <p className="mt-1 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {data.trashed_applications_count}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-text-secondary">File CV Tersimpan</p>
          <p className="mt-1 font-mono text-2xl font-bold text-on-surface tabular-nums">
            {data.cvs_count}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-xs text-text-secondary">
        Catatan Privasi: Admin hanya dapat melihat jumlah agregat lamaran &amp; CV
        serta data langganan. Isi deskripsi pekerjaan, catatan pribadi, dan file
        CV pengguna tetap terlindungi dan tidak ditampilkan.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-on-surface mb-3">
            Riwayat Langganan
          </h2>
          {data.subscriptions.length === 0 ? (
            <p className="text-sm text-text-secondary">Belum ada langganan.</p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {data.subscriptions.map((sub) => (
                <div key={sub.id} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-medium text-on-surface">
                      {sub.plan_name}
                    </p>
                    <p className="text-xs text-text-secondary">
                      Mulai {formatDateTimeID(sub.started_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-surface-subtle border border-border px-2 py-0.5 text-xs">
                      {sub.status}
                    </span>
                    <p className="mt-1 text-xs text-text-secondary">
                      Auto-renew: {sub.auto_renew ? "Ya" : "Tidak"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-on-surface mb-3">
            Riwayat Pembayaran
          </h2>
          {data.payments.length === 0 ? (
            <p className="text-sm text-text-secondary">
              Belum ada catatan pembayaran.
            </p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {data.payments.map((pay) => (
                <div key={pay.id} className="py-3 flex justify-between gap-2">
                  <div>
                    <p className="font-mono font-medium text-on-surface">
                      {formatIDR(pay.amount)}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {pay.payment_gateway || "-"} •{" "}
                      {formatDateTimeID(pay.created_at)}
                    </p>
                  </div>
                  <span className="self-start rounded-full bg-surface-subtle border border-border px-2 py-0.5 text-xs">
                    {pay.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
