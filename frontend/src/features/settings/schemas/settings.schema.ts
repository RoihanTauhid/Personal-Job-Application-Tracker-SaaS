import { z } from "zod";

export const updateProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(100, "Nama lengkap maksimal 100 karakter"),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Kata sandi saat ini wajib diisi"),
    new_password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter")
      .max(72, "Kata sandi baru maksimal 72 karakter"),
    confirm_new_password: z
      .string()
      .min(1, "Konfirmasi kata sandi baru wajib diisi"),
  })
  .refine((data) => data.new_password === data.confirm_new_password, {
    message: "Konfirmasi kata sandi baru tidak cocok",
    path: ["confirm_new_password"],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
