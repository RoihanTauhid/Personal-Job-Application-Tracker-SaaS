import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { VerifyOtpForm } from "@/features/auth/components/verify-otp-form";

export default function VerifyEmailPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md flex flex-col gap-3">
        <div>
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs sm:text-sm font-medium text-text-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors shadow-[0_1px_2px_rgba(23,32,51,0.04)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
        <Suspense
          fallback={
            <div className="h-96 rounded-xl border border-border bg-surface animate-pulse" />
          }
        >
          <VerifyOtpForm />
        </Suspense>
      </div>
    </main>
  );
}
