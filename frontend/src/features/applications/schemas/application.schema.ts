import { z } from "zod";
import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_LOCATIONS,
} from "@/lib/constants/enums";

export const applicationSchema = z
  .object({
    company_name: z
      .string()
      .trim()
      .min(1, "Nama perusahaan wajib diisi")
      .max(255, "Nama perusahaan maksimal 255 karakter"),
    job_position: z
      .string()
      .trim()
      .min(1, "Posisi pekerjaan wajib diisi")
      .max(255, "Posisi pekerjaan maksimal 255 karakter"),
    location: z.string().trim().max(255).optional().or(z.literal("")),
    applied_at: z.string().trim().optional().or(z.literal("")),
    salary: z.string().trim().max(100).optional().or(z.literal("")),
    job_description: z.string().optional().or(z.literal("")),
    qualifications: z.string().optional().or(z.literal("")),
    job_url: z
      .string()
      .trim()
      .max(1000, "Tempat melamar / URL lowongan maksimal 1000 karakter")
      .optional()
      .or(z.literal("")),
    work_location: z
      .enum(WORK_LOCATIONS)
      .optional()
      .or(z.literal("")),
    employment_type: z
      .enum(EMPLOYMENT_TYPES)
      .optional()
      .or(z.literal("")),
    status: z.enum(APPLICATION_STATUSES),
    personal_notes: z.string().optional().or(z.literal("")),
    cv_id: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.status !== "Wishlist" && !data.applied_at) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["applied_at"],
        message: "Tanggal melamar wajib diisi jika status bukan Disimpan",
      });
    }
  });

export type ApplicationFormValues = z.infer<typeof applicationSchema>;
