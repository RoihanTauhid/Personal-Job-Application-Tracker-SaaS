import { Loader2 } from "lucide-react";

export function LoadingState({ label = "Memuat..." }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-lg border border-border bg-surface p-8 text-center">
      <Loader2
        className="h-6 w-6 animate-spin text-primary"
        aria-hidden="true"
      />
      <p className="text-sm text-text-secondary">{label}</p>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6 animate-pulse">
      <div className="h-8 w-52 rounded-lg bg-surface border border-border" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-lg bg-surface border border-border"
          />
        ))}
      </div>
      <div className="h-64 rounded-lg bg-surface border border-border" />
    </div>
  );
}
