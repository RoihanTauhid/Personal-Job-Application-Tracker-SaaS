"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useAdminSettings,
  useUpdateAdminSettings,
} from "@/features/admin/hooks/use-admin";
import { parseApiError } from "@/lib/api/api-error";

const SETTING_LABELS: Record<string, { label: string; help: string }> = {
  site_name: {
    label: "Nama Aplikasi",
    help: "Ditampilkan sebagai identitas utama platform.",
  },
  support_email: {
    label: "Email Dukungan",
    help: "Alamat email kontak bantuan pengguna.",
  },
  maintenance_banner: {
    label: "Banner Pengumuman / Pemeliharaan",
    help: "Kosongkan jika tidak ada pengumuman operasional.",
  },
  trash_retention_days: {
    label: "Masa Retensi Trash (Hari)",
    help: "Durasi penyimpanan lamaran terhapus sebelum pembersihan permanen.",
  },
  allow_public_registration: {
    label: "Izinkan Pendaftaran Publik",
    help: "Isi 'true' untuk membuka registrasi atau 'false' untuk menutup sementara.",
  },
};

export default function AdminSettingsPage() {
  const { data: settings, isLoading, isError, error, refetch } =
    useAdminSettings();
  const updateMutation = useUpdateAdminSettings();
  const [draft, setDraft] = useState<Record<string, string>>({});

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const payload: Record<string, string> = {};
    settings.forEach((s) => {
      payload[s.key] = draft[s.key] ?? s.value;
    });
    try {
      await updateMutation.mutateAsync(payload);
      toast.success("Pengaturan operasional berhasil disimpan");
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  if (isLoading) {
    return <LoadingState label="Memuat pengaturan sistem..." />;
  }

  if (isError || !settings) {
    return (
      <ErrorState
        message={parseApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Pengaturan Sistem
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Konfigurasi operasional non-rahasia aplikasi. Secret key, JWT, dan
          kredensial API eksternal tetap hanya disimpan di environment server.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-5"
      >
        {settings.map((item) => {
          const meta = SETTING_LABELS[item.key] || {
            label: item.key,
            help: "Pengaturan operasional sistem",
          };
          return (
            <div key={item.key} className="flex flex-col gap-1.5">
              <Label htmlFor={`setting-${item.key}`}>{meta.label}</Label>
              <Input
                id={`setting-${item.key}`}
                value={draft[item.key] ?? item.value}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    [item.key]: e.target.value,
                  }))
                }
              />
              <p className="text-xs text-text-secondary">{meta.help}</p>
            </div>
          );
        })}

        <div className="flex justify-end pt-2 border-t border-border">
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending
              ? "Menyimpan..."
              : "Simpan Pengaturan Sistem"}
          </Button>
        </div>
      </form>
    </div>
  );
}
