import { apiClient } from "@/lib/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  MySubscriptionDTO,
  PlanDTO,
  UserFeatureDTO,
} from "../types/saas.types";

export const saasService = {
  async getPublicPlans(): Promise<PlanDTO[]> {
    const res = await apiClient.get<ApiResponse<PlanDTO[]>>("/plans");
    return res.data.data ?? [];
  },

  async getUserFeatures(): Promise<UserFeatureDTO[]> {
    const res = await apiClient.get<ApiResponse<UserFeatureDTO[]>>("/features");
    return res.data.data ?? [];
  },

  async getMySubscription(): Promise<MySubscriptionDTO> {
    const res = await apiClient.get<ApiResponse<MySubscriptionDTO>>(
      "/users/me/subscription"
    );
    return res.data.data;
  },
};
