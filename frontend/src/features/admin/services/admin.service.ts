import { apiClient } from "@/lib/api/axios";
import type { ApiResponse, PaginatedResponse } from "@/types/api";
import type { FeatureAvailabilityStatus } from "@/features/saas/types/saas.types";
import type {
  ActivityLogDTO,
  AdminAnalyticsDTO,
  AdminDashboardDTO,
  AdminFeatureDTO,
  AdminPaginated,
  AdminPaymentRowDTO,
  AdminPlanDTO,
  AdminSubscriptionRowDTO,
  AdminUserDetailDTO,
  AdminUserRowDTO,
  SystemSettingDTO,
} from "../types/admin.types";

export const adminService = {
  async getDashboard(): Promise<AdminDashboardDTO> {
    const res = await apiClient.get<ApiResponse<AdminDashboardDTO>>(
      "/admin/dashboard"
    );
    return res.data.data;
  },

  async listUsers(params: {
    search?: string;
    role?: string;
    status?: string;
    plan_code?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminPaginated<AdminUserRowDTO>> {
    const res = await apiClient.get<PaginatedResponse<AdminUserRowDTO>>(
      "/admin/users",
      { params }
    );
    return { data: res.data.data ?? [], meta: res.data.meta };
  },

  async getUserDetail(id: string): Promise<AdminUserDetailDTO> {
    const res = await apiClient.get<ApiResponse<AdminUserDetailDTO>>(
      `/admin/users/${id}`
    );
    return res.data.data;
  },

  async updateUserStatus(
    id: string,
    payload: { account_status: "active" | "suspended"; suspended_reason?: string }
  ): Promise<AdminUserDetailDTO> {
    const res = await apiClient.patch<ApiResponse<AdminUserDetailDTO>>(
      `/admin/users/${id}/status`,
      payload
    );
    return res.data.data;
  },

  async deleteUser(id: string): Promise<void> {
    await apiClient.delete(`/admin/users/${id}`);
  },

  async listPlans(): Promise<AdminPlanDTO[]> {
    const res = await apiClient.get<ApiResponse<AdminPlanDTO[]>>(
      "/admin/plans"
    );
    return res.data.data ?? [];
  },

  async createPlan(payload: {
    name: string;
    code: string;
    description?: string | null;
    price: number;
    billing_period: "free" | "monthly" | "yearly";
    max_active_applications: number | null;
    max_cvs: number | null;
    ai_monthly_quota: number;
    is_active: boolean;
  }): Promise<AdminPlanDTO> {
    const res = await apiClient.post<ApiResponse<AdminPlanDTO>>(
      "/admin/plans",
      payload
    );
    return res.data.data;
  },

  async updatePlan(
    id: string,
    payload: {
      name: string;
      description?: string | null;
      price: number;
      billing_period: "free" | "monthly" | "yearly";
      max_active_applications: number | null;
      max_cvs: number | null;
      ai_monthly_quota: number;
      is_active: boolean;
    }
  ): Promise<AdminPlanDTO> {
    const res = await apiClient.patch<ApiResponse<AdminPlanDTO>>(
      `/admin/plans/${id}`,
      payload
    );
    return res.data.data;
  },

  async updatePlanFeatures(
    id: string,
    features: { feature_code: string; is_enabled: boolean; usage_limit: number | null }[]
  ): Promise<AdminPlanDTO> {
    const res = await apiClient.put<ApiResponse<AdminPlanDTO>>(
      `/admin/plans/${id}/features`,
      { features }
    );
    return res.data.data;
  },

  async listFeatures(): Promise<AdminFeatureDTO[]> {
    const res = await apiClient.get<ApiResponse<AdminFeatureDTO[]>>(
      "/admin/features"
    );
    return res.data.data ?? [];
  },

  async updateFeature(
    code: string,
    payload: {
      availability_status: FeatureAvailabilityStatus;
      is_visible?: boolean;
      name?: string;
      description?: string | null;
    }
  ): Promise<AdminFeatureDTO> {
    const res = await apiClient.patch<ApiResponse<AdminFeatureDTO>>(
      `/admin/features/${code}`,
      payload
    );
    return res.data.data;
  },

  async listSubscriptions(params: {
    search?: string;
    status?: string;
    plan_code?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminPaginated<AdminSubscriptionRowDTO>> {
    const res = await apiClient.get<
      PaginatedResponse<AdminSubscriptionRowDTO>
    >("/admin/subscriptions", { params });
    return { data: res.data.data ?? [], meta: res.data.meta };
  },

  async updateSubscription(
    id: string,
    payload: { status: string; plan_id?: string; auto_renew?: boolean }
  ): Promise<AdminSubscriptionRowDTO> {
    const res = await apiClient.patch<ApiResponse<AdminSubscriptionRowDTO>>(
      `/admin/subscriptions/${id}`,
      payload
    );
    return res.data.data;
  },

  async listPayments(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminPaginated<AdminPaymentRowDTO>> {
    const res = await apiClient.get<PaginatedResponse<AdminPaymentRowDTO>>(
      "/admin/payments",
      { params }
    );
    return { data: res.data.data ?? [], meta: res.data.meta };
  },

  async getAnalytics(): Promise<AdminAnalyticsDTO> {
    const res = await apiClient.get<ApiResponse<AdminAnalyticsDTO>>(
      "/admin/analytics"
    );
    return res.data.data;
  },

  async listSettings(): Promise<SystemSettingDTO[]> {
    const res = await apiClient.get<ApiResponse<SystemSettingDTO[]>>(
      "/admin/settings"
    );
    return res.data.data ?? [];
  },

  async updateSettings(
    settings: Record<string, string>
  ): Promise<SystemSettingDTO[]> {
    const res = await apiClient.put<ApiResponse<SystemSettingDTO[]>>(
      "/admin/settings",
      { settings }
    );
    return res.data.data ?? [];
  },

  async listActivityLogs(params: {
    search?: string;
    entity_type?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminPaginated<ActivityLogDTO>> {
    const res = await apiClient.get<PaginatedResponse<ActivityLogDTO>>(
      "/admin/activity-logs",
      { params }
    );
    return { data: res.data.data ?? [], meta: res.data.meta };
  },
};
