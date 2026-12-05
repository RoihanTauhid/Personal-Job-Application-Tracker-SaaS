import { apiClient } from "@/lib/api/axios";
import type { ApiResponse } from "@/types/api";
import type { DashboardSummary } from "../types/dashboard.types";

export const dashboardService = {
  async getSummary(): Promise<DashboardSummary> {
    const res = await apiClient.get<ApiResponse<DashboardSummary>>("/dashboard");
    return res.data.data;
  },
};
