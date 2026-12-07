"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/shared/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseApiError } from "@/lib/api/api-error";
import { useResendOTP, useVerifyOTP } from "../hooks/use-auth";
import {
  verifyOtpSchema,
  type VerifyOtpFormValues,
} from "../schemas/auth.schema";

export function VerifyOtpForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";

  const [serverError, setServerError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(initialEmail ? 60 : 0);

  const verifyMutation = useVerifyOTP();
  const resendMutation = useResendOTP();

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: initialEmail, code: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const onSubmit = async (values: VerifyOtpFormValues) => {
    setServerError(null);
    try {
      await verifyMutation.mutateAsync(values);
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.fields) {
        Object.entries(apiErr.fields).forEach(([field, message]) => {
          if (field === "email" || field === "code") {
            setError(field, { message });
          }
        });
      }
      setServerError(apiErr.message);
    }
  };

  const handleResend = async () => {
    setServerError(null);
    const email = getValues("email").trim();
    if (!email) {
      setError("email", { message: "Masukkan alamat email Anda terlebih dahulu" });
      return;
    }
    try {
      await resendMutation.mutateAsync({ email });
      setCooldown(60);
    } catch (err) {
      const apiErr = parseApiError(err);
      toast.error(apiErr.message);
    }
  };

  const pending = isSubmitting || verifyMutation.isPending;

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
            Verifikasi Email Anda
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Masukkan 6 digit kode OTP yang telah kami kirim ke email Anda untuk
            mengaktifkan akun.
          </p>
        </div>
      </header>

      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-subtle p-3 text-xs text-text-secondary">
        <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span>
          Periksa folder <strong>Kotak Masuk</strong> atau <strong>Spam</strong>{" "}
          pada email Anda. Kode OTP berlaku selama 10 menit.
        </span>
      </div>

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg bg-danger-soft p-3 text-on-danger-soft"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-sm">{serverError}</span>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="verify-email">Alamat Email</Label>
          <Input
            id="verify-email"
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
          <Label htmlFor="verify-otp-code">Kode OTP (6 Digit)</Label>
          <Input
            id="verify-otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            className="text-center font-mono text-lg tracking-[0.4em]"
            {...register("code", {
              onChange: (e) => {
                const digits = String(e.target.value || "").replace(/\D/g, "").slice(0, 6);
                setValue("code", digits, { shouldValidate: false });
              },
            })}
          />
          {errors.code ? (
            <p className="text-xs text-danger">{errors.code.message}</p>
          ) : null}
        </div>

        <Button type="submit" disabled={pending} className="w-full mt-1">
          {pending ? "Memverifikasi..." : "Verifikasi Akun"}
        </Button>
      </form>

      <div className="flex flex-col items-center gap-2 border-t border-border pt-4 text-center">
        <p className="text-xs text-text-secondary">
          Tidak menerima kode atau kode kedaluwarsa?
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={cooldown > 0 || resendMutation.isPending}
          onClick={() => void handleResend()}
        >
          {resendMutation.isPending
            ? "Mengirim ulang..."
            : cooldown > 0
            ? `Kirim ulang kode (${cooldown}d)`
            : "Kirim Ulang Kode OTP"}
        </Button>

        <p className="mt-2 text-sm text-text-secondary">
          Sudah terverifikasi?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
