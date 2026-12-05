"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { LoadingState } from "@/components/shared/loading";
import { useCurrentUser, useLogout } from "@/features/auth/hooks/use-auth";
import { useMySubscription } from "@/features/saas/hooks/use-saas";
import { parseApiError } from "@/lib/api/api-error";
import { getInitials } from "@/lib/utils/format";
import {
  useChangePassword,
  useDeleteAccount,
  useUpdateProfile,
} from "../hooks/use-settings";
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordFormValues,
  type UpdateProfileFormValues,
} from "../schemas/settings.schema";

export function SettingsPageClient() {
  const { data: user, isLoading } = useCurrentUser(true);
  const { data: subscription } = useMySubscription(Boolean(user));
  const logoutMutation = useLogout();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  const deleteAccountMutation = useDeleteAccount();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const profileForm = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { full_name: user?.full_name ?? "" },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({ full_name: user.full_name });
    }
  }, [user, profileForm]);

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_new_password: "",
    },
  });

  if (isLoading || !user) {
    return <LoadingState label="Memuat pengaturan akun..." />;
  }

  const onSaveProfile = async (values: UpdateProfileFormValues) => {
    try {
      await updateProfileMutation.mutateAsync(values.full_name);
      toast.success("Profil berhasil diperbarui");
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.fields?.full_name) {
        profileForm.setError("full_name", { message: apiErr.fields.full_name });
      }
      toast.error(apiErr.message);
    }
  };

  const onChangePassword = async (values: ChangePasswordFormValues) => {
    try {
      await changePasswordMutation.mutateAsync({
        currentPassword: values.current_password,
        newPassword: values.new_password,
      });
      passwordForm.reset();
      toast.success("Kata sandi berhasil diperbarui");
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.fields?.current_password) {
        passwordForm.setError("current_password", {
          message: apiErr.fields.current_password,
        });
      }
      if (apiErr.fields?.new_password) {
        passwordForm.setError("new_password", {
          message: apiErr.fields.new_password,
        });
      }
      toast.error(apiErr.message);
    }
  };

  const onConfirmDeleteAccount = async () => {
    try {
      await deleteAccountMutation.mutateAsync();
      toast.success("Akun berhasil dihapus secara permanen");
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          Pengaturan Akun
        </h1>
        <p className="mt-1 text-sm text-on-surface-subtle">
          Kelola informasi profil pribadi, keamanan kata sandi, dan siklus
          hidup akun Anda.
        </p>
      </section>

      {/* Informasi Profil */}
      <section className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-5">
        <div className="flex items-center gap-4 border-b border-border pb-5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-border bg-primary-soft text-lg font-semibold text-primary">
            {getInitials(user.full_name)}
          </span>
          <div>
            <h2 className="text-base font-semibold text-on-surface">
              Informasi Profil
            </h2>
            <p className="text-xs text-text-secondary">
              Perbarui nama tampilan Anda. Alamat email terikat dengan akun.
            </p>
          </div>
        </div>

        <form
          onSubmit={profileForm.handleSubmit(onSaveProfile)}
          className="flex flex-col gap-4"
          noValidate
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settings-full-name">Nama Lengkap</Label>
            <Input
              id="settings-full-name"
              {...profileForm.register("full_name")}
            />
            {profileForm.formState.errors.full_name ? (
              <p className="text-xs text-danger">
                {profileForm.formState.errors.full_name.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settings-email">Alamat Email</Label>
            <Input id="settings-email" value={user.email} disabled readOnly />
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              disabled={updateProfileMutation.isPending}
            >
              {updateProfileMutation.isPending
                ? "Menyimpan..."
                : "Simpan Profil"}
            </Button>
          </div>
        </form>
      </section>

      {/* Paket & Langganan Saya */}
      <section
        id="subscription"
        className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-on-surface">
              Paket &amp; Langganan
            </h2>
            <p className="text-xs text-text-secondary">
              Status paket aktif dan kuota penggunaan akun Anda.
            </p>
          </div>
          <Link
            href="/berlangganan"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-medium text-on-surface hover:bg-surface-subtle transition-colors"
          >
            Bandingkan Paket
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-border bg-surface-subtle p-4 text-sm">
          <div>
            <p className="text-xs text-text-secondary">Paket Aktif</p>
            <p className="mt-0.5 font-semibold text-on-surface">
              {subscription?.plan_name || user.plan_name || "Free"}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Batas Lamaran Aktif</p>
            <p className="mt-0.5 font-medium text-on-surface">
              {subscription?.max_active_applications ?? "Tanpa batas"}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Batas File CV</p>
            <p className="mt-0.5 font-medium text-on-surface">
              {subscription?.max_cvs ?? "Tanpa batas"}
            </p>
          </div>
        </div>
      </section>

      {/* Ubah Kata Sandi */}
      <section
        id="security"
        className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-5"
      >
        <div>
          <h2 className="text-base font-semibold text-on-surface">
            Ubah Kata Sandi
          </h2>
          <p className="text-xs text-text-secondary">
            Gunakan kata sandi yang kuat dengan minimal 8 karakter.
          </p>
        </div>

        <form
          onSubmit={passwordForm.handleSubmit(onChangePassword)}
          className="flex flex-col gap-4"
          noValidate
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settings-current-pw">Kata Sandi Saat Ini</Label>
            <Input
              id="settings-current-pw"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi saat ini"
              {...passwordForm.register("current_password")}
            />
            {passwordForm.formState.errors.current_password ? (
              <p className="text-xs text-danger">
                {passwordForm.formState.errors.current_password.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-new-pw">Kata Sandi Baru</Label>
              <Input
                id="settings-new-pw"
                type="password"
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                {...passwordForm.register("new_password")}
              />
              {passwordForm.formState.errors.new_password ? (
                <p className="text-xs text-danger">
                  {passwordForm.formState.errors.new_password.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="settings-confirm-pw">
                Konfirmasi Kata Sandi Baru
              </Label>
              <Input
                id="settings-confirm-pw"
                type="password"
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                {...passwordForm.register("confirm_new_password")}
              />
              {passwordForm.formState.errors.confirm_new_password ? (
                <p className="text-xs text-danger">
                  {passwordForm.formState.errors.confirm_new_password.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              variant="outline"
              disabled={changePasswordMutation.isPending}
            >
              {changePasswordMutation.isPending
                ? "Memperbarui..."
                : "Perbarui Kata Sandi"}
            </Button>
          </div>
        </form>
      </section>

      {/* Sesi Akun / Keluar */}
      <section className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-on-surface">
            Sesi Akun
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-text-secondary">
            Akhiri sesi login Anda di perangkat ini dengan aman.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
          className="shrink-0"
        >
          {logoutMutation.isPending ? "Sedang keluar..." : "Keluar"}
        </Button>
      </section>

      {/* Zona Berbahaya: Hapus Akun */}
      <section className="rounded-lg border border-danger bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-danger">Hapus Akun</h2>
          <p className="mt-1 text-xs sm:text-sm text-text-secondary">
            Hapus permanen akun Anda beserta seluruh data lamaran kerja,
            riwayat status, dan semua file CV yang diunggah.
          </p>
        </div>

        <Button
          type="button"
          variant="destructive"
          onClick={() => {
            setDeleteConfirmation("");
            setDeleteDialogOpen(true);
          }}
          className="shrink-0"
        >
          Hapus Akun
        </Button>
      </section>

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={onConfirmDeleteAccount}
        variant="warning"
        title="Hapus Akun Secara Permanen?"
        description="Seluruh data Anda—termasuk semua lamaran pekerjaan, riwayat status, catatan pribadi, dan file CV yang diunggah—akan dihapus permanen dan tidak dapat dipulihkan."
        confirmLabel="Hapus Akun Saya"
        isLoading={deleteAccountMutation.isPending}
        confirmDisabled={deleteConfirmation.trim() !== "DELETE"}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirm-delete-input">
            Ketik <strong>DELETE</strong> untuk konfirmasi
          </Label>
          <Input
            id="confirm-delete-input"
            value={deleteConfirmation}
            onChange={(e) => setDeleteConfirmation(e.target.value)}
            placeholder="DELETE"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
