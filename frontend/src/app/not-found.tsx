import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl p-8 shadow-sm text-center flex flex-col items-center gap-4">
        <span className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center">
          <FileQuestion className="w-6 h-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-on-surface">
            Halaman tidak ditemukan
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Halaman yang Anda cari tidak tersedia atau telah dipindahkan.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-hover transition-colors"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </main>
  );
}
