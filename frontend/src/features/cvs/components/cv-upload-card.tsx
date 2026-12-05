"use client";

import { useRef, useState, type DragEvent } from "react";
import { AlertCircle, FileUp, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseApiError } from "@/lib/api/api-error";
import { cn } from "@/lib/utils/cn";
import { formatFileSize } from "@/lib/utils/format";
import { useUploadCv } from "../hooks/use-cvs";
import { cvLabelSchema, validateCvFile } from "../schemas/cv.schema";

export function CvUploadCard() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [label, setLabel] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const uploadMutation = useUploadCv();

  const handleFilePick = (file: File | null) => {
    setErrorMsg(null);
    if (!file) return;
    const validationErr = validateCvFile(file);
    if (validationErr) {
      setErrorMsg(validationErr);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!label.trim()) {
      const base = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      setLabel(base.slice(0, 100));
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFilePick(file);
  };

  const handleUpload = async () => {
    setErrorMsg(null);
    const labelRes = cvLabelSchema.safeParse({ label });
    if (!labelRes.success) {
      setErrorMsg(labelRes.error.issues[0]?.message ?? "Label CV wajib diisi");
      return;
    }
    const fileErr = validateCvFile(selectedFile);
    if (fileErr || !selectedFile) {
      setErrorMsg(fileErr ?? "Pilih file CV terlebih dahulu");
      return;
    }

    try {
      setProgress(0);
      await uploadMutation.mutateAsync({
        label: labelRes.data.label,
        file: selectedFile,
        onProgress: setProgress,
      });
      setLabel("");
      setSelectedFile(null);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.success("CV berhasil diunggah dan siap ditautkan ke lamaran.");
    } catch (err) {
      setProgress(0);
      setErrorMsg(parseApiError(err).message);
    }
  };

  return (
    <section className="rounded-lg border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex-1 flex flex-col gap-1.5">
          <Label htmlFor="cv-label-input">Label CV *</Label>
          <Input
            id="cv-label-input"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="cth. CV Frontend Developer"
            maxLength={100}
          />
        </div>

        <Button
          type="button"
          onClick={handleUpload}
          disabled={uploadMutation.isPending}
          className="shrink-0"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {uploadMutation.isPending ? `Mengunggah ${progress}%` : "Unggah CV"}
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        className="hidden"
        onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "cursor-pointer rounded-lg border-2 border-dashed p-6 bg-surface-subtle flex flex-col items-center justify-center text-center gap-2 transition-colors",
          isDragging
            ? "border-primary bg-primary-soft/30"
            : "border-border-strong hover:border-primary/60"
        )}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </span>
        {selectedFile ? (
          <div>
            <p className="text-sm font-medium text-on-surface">
              {selectedFile.name}
            </p>
            <p className="mt-0.5 font-mono text-xs text-text-secondary">
              {formatFileSize(selectedFile.size)} · Klik untuk mengganti file
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm font-medium text-on-surface">
              Seret file PDF, DOC, atau DOCX ke sini, atau klik untuk memilih
            </p>
            <p className="mt-0.5 text-xs text-text-secondary">
              Ukuran maksimal 5 MB · Format PDF disarankan
            </p>
          </div>
        )}
      </div>

      {uploadMutation.isPending ? (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full bg-primary transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-danger-soft p-3 text-on-danger-soft text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}
    </section>
  );
}
