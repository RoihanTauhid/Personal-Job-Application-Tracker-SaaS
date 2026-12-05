"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { USER_PROFILE_QUERY_KEY } from "@/features/auth/hooks/use-auth";
import { clearClientCsrfToken } from "@/lib/api/axios";
import { settingsService } from "../services/settings.service";

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fullName: string) => settingsService.updateProfile(fullName),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USER_PROFILE_QUERY_KEY });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: ({
      currentPassword,
      newPassword,
    }: {
      currentPassword: string;
      newPassword: string;
    }) => settingsService.changePassword(currentPassword, newPassword),
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => settingsService.deleteAccount(),
    onSuccess: () => {
      clearClientCsrfToken();
      queryClient.clear();
      router.replace("/login");
    },
  });
}
