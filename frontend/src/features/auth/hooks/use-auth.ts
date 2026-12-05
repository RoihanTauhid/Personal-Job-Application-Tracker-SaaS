"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clearClientCsrfToken } from "@/lib/api/axios";
import { parseApiError } from "@/lib/api/api-error";
import { authService } from "../services/auth.service";
import type { LoginPayload, RegisterPayload } from "../types/auth.types";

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
      await authService.register(payload);
      await authService.login({
        email: payload.email,
        password: payload.password,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY });
      toast.success("Akun berhasil dibuat");
      router.replace("/dashboard");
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
