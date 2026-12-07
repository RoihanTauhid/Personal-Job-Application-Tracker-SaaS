"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseApiError } from "@/lib/api/api-error";
import { useLogin } from "../hooks/use-auth";
import { loginSchema, type LoginFormValues } from "../schemas/auth.schema";

export function LoginForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: initialEmail, password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setUnverifiedEmail(null);
    try {
      await loginMutation.mutateAsync(values);
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.fields) {
        Object.entries(apiErr.fields).forEach(([field, message]) => {
          if (field === "email" || field === "password") {
            setError(field, { message });
          }
        });
      }
      if (apiErr.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(values.email);
      }
      setServerError(apiErr.message);
    }
  };

  const pending = isSubmitting || loginMutation.isPending;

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
            Masuk ke Jejak Karir
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Kelola lamaran kerja dan versi CV Anda dalam satu ruang kerja.
          </p>
        </div>
      </header>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg bg-danger-soft p-3 text-on-danger-soft"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex flex-col gap-1.5 text-sm">
            <span>{serverError}</span>
            {unverifiedEmail ? (
              <Link
                href={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="font-semibold underline underline-offset-2 hover:opacity-85"
              >
                Masukkan Kode OTP Verifikasi →
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="login-email">Alamat Email</Label>
          <Input
            id="login-email"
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
          <Label htmlFor="login-password">Kata Sandi</Label>
          <div className="relative flex items-center">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi Anda"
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

        <Button type="submit" disabled={pending} className="w-full mt-1">
          {pending ? "Sedang masuk..." : "Masuk"}
        </Button>
      </form>

      <footer className="border-t border-border pt-4 text-center">
        <p className="text-sm text-text-secondary">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Daftar akun baru
          </Link>
        </p>
      </footer>
    </div>
  );
}
