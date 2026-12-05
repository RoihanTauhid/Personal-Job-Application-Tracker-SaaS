export const APPLICATION_STATUSES = [
  "Wishlist",
  "Applied",
  "Screening",
  "Assessment",
  "Interview",
  "Offering",
  "Accepted",
  "Rejected",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  Wishlist: "Disimpan",
  Applied: "Sudah Dilamar",
  Screening: "Seleksi Awal",
  Assessment: "Tes / Asesmen",
  Interview: "Wawancara",
  Offering: "Penawaran Kerja",
  Accepted: "Diterima",
  Rejected: "Ditolak",
  Withdrawn: "Mengundurkan Diri",
};

export const WORK_LOCATIONS = ["WFO", "WFH", "Hybrid", "Remote"] as const;
export type WorkLocation = (typeof WORK_LOCATIONS)[number];

export const WORK_LOCATION_LABELS: Record<WorkLocation, string> = {
  WFO: "Dari Kantor (WFO)",
  WFH: "Dari Rumah (WFH)",
  Hybrid: "Kombinasi (Hybrid)",
  Remote: "Jarak Jauh (Remote)",
};

export const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Internship",
  "Contract",
  "Freelance",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  "Full-time": "Penuh Waktu",
  "Part-time": "Paruh Waktu",
  Internship: "Magang",
  Contract: "Kontrak",
  Freelance: "Pekerja Lepas",
};

export function getStatusLabel(status?: string | null): string {
  if (!status) return "—";
  return STATUS_LABELS[status as ApplicationStatus] ?? status;
}

export function getWorkLocationLabel(location?: string | null): string {
  if (!location) return "—";
  return WORK_LOCATION_LABELS[location as WorkLocation] ?? location;
}

export function getEmploymentTypeLabel(type?: string | null): string {
  if (!type) return "—";
  return EMPLOYMENT_TYPE_LABELS[type as EmploymentType] ?? type;
}

export const STATUS_BADGE_CLASSES: Record<ApplicationStatus, string> = {
  Wishlist: "bg-neutral-soft text-on-neutral-soft",
  Applied: "bg-secondary-soft text-on-secondary-soft",
  Screening: "bg-info-soft text-on-info-soft",
  Assessment: "bg-primary-soft text-on-primary-soft",
  Interview: "bg-warning-soft text-on-warning-soft",
  Offering: "bg-offering-soft text-on-offering-soft",
  Accepted: "bg-success-soft text-on-success-soft",
  Rejected: "bg-danger-soft text-on-danger-soft",
  Withdrawn: "bg-neutral-soft text-on-neutral-soft",
};

export const STATUS_DOT_CLASSES: Record<ApplicationStatus, string> = {
  Wishlist: "bg-text-secondary",
  Applied: "bg-secondary",
  Screening: "bg-on-info-soft",
  Assessment: "bg-primary",
  Interview: "bg-warning",
  Offering: "bg-on-offering-soft",
  Accepted: "bg-success",
  Rejected: "bg-danger",
  Withdrawn: "bg-text-muted",
};

export const MAX_CV_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_CV_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;
