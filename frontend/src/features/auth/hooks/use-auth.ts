"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clearClientCsrfToken } from "@/lib/api/axios";
import { parseApiError } from "@/lib/api/api-error";
import { authService } from "../services/auth.service";
import type {
  LoginPayload,
  RegisterPayload,
  ResendOTPPayload,
  VerifyOTPPayload,
} from "../types/auth.types";

export const USER_PROFILE_QUERY_KEY = ["user-profile"] as const;

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: USER_PROFILE_QUERY_KEY,
    queryFn: () => authService.getCurrentUser(),
    enabled,
    retry: false,
    staleTime: 60 * 1000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY });
      toast.success("Selamat datang kembali di Jejak Karir");
      if (data?.user?.role === "admin") {
        router.replace("/admin");
      } else {
        router.replace("/dashboard");
      }
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const registered = await authService.register(payload);
      if (!registered.requires_verification) {
        await authService.login({
          email: payload.email,
          password: payload.password,
        });
      }
      return registered;
    },
    onSuccess: async (registered) => {
      if (registered.requires_verification) {
        toast.success("Akun dibuat! Masukkan kode OTP yang dikirim ke email Anda.");
        router.push(
          `/verify-email?email=${encodeURIComponent(registered.email)}`
        );
        return;
      }
      await queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY });
      toast.success("Akun berhasil dibuat");
      router.replace("/dashboard");
    },
  });
}

export function useVerifyOTP() {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: VerifyOTPPayload) => authService.verifyOTP(payload),
    onSuccess: (_data, variables) => {
      toast.success("Email berhasil diverifikasi! Silakan masuk.");
      router.replace(
        `/login?email=${encodeURIComponent(variables.email)}`
      );
    },
  });
}

export function useResendOTP() {
  return useMutation({
    mutationFn: (payload: ResendOTPPayload) => authService.resendOTP(payload),
    onSuccess: () => {
      toast.success("Kode OTP baru telah dikirim jika email terdaftar.");
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      clearClientCsrfToken();
      queryClient.clear();
      router.replace("/login");
    },
    onError: (err) => {
      const parsed = parseApiError(err);
      toast.error(parsed.message);
    },
  });
}
