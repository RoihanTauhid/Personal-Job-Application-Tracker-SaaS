import { apiClient } from "@/lib/api/axios";
import type { User } from "@/features/auth/types/auth.types";
import type { ApiResponse } from "@/types/api";

export const settingsService = {
  async updateProfile(fullName: string): Promise<User> {
    const res = await apiClient.patch<ApiResponse<User>>("/users/me", {
      full_name: fullName,
    });
    return res.data.data;
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    await apiClient.patch("/users/me/password", {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },

  async deleteAccount(): Promise<void> {
    await apiClient.delete("/users/me", {
      data: { confirmation: "DELETE" },
    });
  },
};
