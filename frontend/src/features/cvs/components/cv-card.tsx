"use client";

import { useState } from "react";
import { Download, FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { parseApiError } from "@/lib/api/api-error";
import { formatDisplayDate, formatFileSize } from "@/lib/utils/format";
import { cvService } from "../services/cv.service";
import type { CVItem } from "../types/cv.types";

interface CvCardProps {
  cv: CVItem;
  onDelete: (cv: CVItem) => void;
}

export function CvCard({ cv, onDelete }: CvCardProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await cvService.download(cv);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="rounded-lg border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col justify-between gap-4">
      <header className="flex items-start gap-3 min-w-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-on-surface">
            {cv.label}
          </h2>
          <p className="truncate text-xs text-text-secondary mt-0.5">
            {cv.original_filename}
          </p>
        </div>
      </header>

      <div className="flex items-center justify-between text-text-secondary">
        <span className="font-mono text-xs tabular-nums">
          {formatFileSize(cv.file_size)}
        </span>
        <span className="text-xs">
          Diunggah {formatDisplayDate(cv.created_at)}
        </span>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-border pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDownload}
          disabled={downloading}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {downloading ? "Mengunduh..." : "Unduh"}
        </Button>

        <Button
          type="button"
          variant="destructiveSoft"
          size="sm"
          onClick={() => onDelete(cv)}
          aria-label={`Hapus ${cv.label}`}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </footer>
    </article>
  );
}
