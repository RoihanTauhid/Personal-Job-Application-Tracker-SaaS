"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseApiError } from "@/lib/api/api-error";
import { useRegister } from "../hooks/use-auth";
import {
  registerSchema,
  type RegisterFormValues,
} from "../schemas/auth.schema";

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerMutation.mutateAsync({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
      });
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.fields) {
        Object.entries(apiErr.fields).forEach(([field, message]) => {
          if (
            field === "full_name" ||
            field === "email" ||
            field === "password"
          ) {
            setError(field, { message });
          }
        });
      }
      setServerError(apiErr.message);
    }
  };

  const pending = isSubmitting || registerMutation.isPending;

  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-6">
      <header className="flex flex-col items-center text-center gap-3">
        <Link
          href="/"
          aria-label="Kembali ke beranda Jejak Karir"
          className="inline-flex rounded-xl transition-transform hover:scale-[1.02]"
        >
          <BrandMark className="h-11 w-11" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            Buat Akun Baru
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Mulai catat lamaran pekerjaan dan versi CV Anda dalam hitungan menit.
          </p>
        </div>
      </header>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg bg-danger-soft p-3 text-on-danger-soft"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-sm">{serverError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3.5" noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reg-name">Nama Lengkap</Label>
          <Input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="cth. Raka Pratama"
            {...register("full_name")}
          />
          {errors.full_name ? (
            <p className="text-xs text-danger">{errors.full_name.message}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reg-email">Alamat Email</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="nama@contoh.com"
            {...register("email")}
          />
          {errors.email ? (
            <p className="text-xs text-danger">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reg-password">Kata Sandi</Label>
          <div className="relative flex items-center">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              className="pr-10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
              }
              className="absolute right-3 text-text-secondary hover:text-on-surface cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p className="text-xs text-danger">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reg-confirm">Konfirmasi Kata Sandi</Label>
          <Input
            id="reg-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi Anda"
            {...register("confirm_password")}
          />
          {errors.confirm_password ? (
            <p className="text-xs text-danger">
              {errors.confirm_password.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" disabled={pending} className="w-full mt-2">
          {pending ? "Membuat akun..." : "Buat Akun"}
        </Button>
      </form>

      <footer className="border-t border-border pt-4 text-center">
        <p className="text-sm text-text-secondary">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Masuk
          </Link>
        </p>
      </footer>
    </div>
  );
}
