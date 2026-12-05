import { z } from "zod";
import {
  ALLOWED_CV_EXTENSIONS,
  MAX_CV_FILE_SIZE_BYTES,
} from "@/lib/constants/enums";

export const cvLabelSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Label CV wajib diisi")
    .max(100, "Label CV maksimal 100 karakter"),
});

export type CvLabelFormValues = z.infer<typeof cvLabelSchema>;

export function validateCvFile(file: File | null): string | null {
  if (!file) return "Pilih file CV untuk diunggah";
  if (file.size <= 0) return "File yang dipilih kosong";
  if (file.size > MAX_CV_FILE_SIZE_BYTES) {
    return "Ukuran file melebihi batas maksimal 5 MB";
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_CV_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );
  if (!hasAllowedExt) {
    return "Hanya mendukung file berformat PDF, DOC, dan DOCX";
  }
  return null;
}
