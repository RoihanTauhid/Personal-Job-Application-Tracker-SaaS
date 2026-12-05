import { format, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export function formatDisplayDate(value?: string | null): string {
  if (!value) return "—";
  try {
    const parsed = parseISO(value);
    return format(parsed, "dd MMM yyyy", { locale: idLocale });
  } catch {
    return value;
  }
}

export function formatDisplayDateTime(value?: string | null): string {
  if (!value) return "—";
  try {
    const parsed = parseISO(value);
    return format(parsed, "dd MMM yyyy · HH:mm", { locale: idLocale });
  } catch {
    return value;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
