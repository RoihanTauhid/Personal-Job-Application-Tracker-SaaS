import { apiClient } from "@/lib/api/axios";
import type { ApiResponse, PaginatedResponse } from "@/types/api";
import type {
  ApplicationDetail,
  ApplicationFilters,
  ApplicationListItem,
  ApplicationMutationPayload,
  PartialApplicationPayload,
  StatusHistoryItem,
} from "../types/application.types";

export const applicationService = {
  async list(
    filters: ApplicationFilters
  ): Promise<PaginatedResponse<ApplicationListItem>> {
    const params: Record<string, string | number> = {
      page: filters.page,
      limit: filters.limit,
    };
    if (filters.search) params.search = filters.search;
    if (filters.status) params.status = filters.status;
    if (filters.work_location) params.work_location = filters.work_location;
    if (filters.employment_type)
      params.employment_type = filters.employment_type;

    const res = await apiClient.get<PaginatedResponse<ApplicationListItem>>(
      "/applications",
      { params }
    );
    return res.data;
  },

  async getById(id: string): Promise<ApplicationDetail> {
    const res = await apiClient.get<ApiResponse<ApplicationDetail>>(
      `/applications/${id}`
    );
    return res.data.data;
  },

  async getHistory(id: string): Promise<StatusHistoryItem[]> {
    const res = await apiClient.get<ApiResponse<StatusHistoryItem[]>>(
      `/applications/${id}/history`
    );
    return res.data.data;
  },

  async create(payload: ApplicationMutationPayload): Promise<ApplicationDetail> {
    const res = await apiClient.post<ApiResponse<ApplicationDetail>>(
      "/applications",
      payload
    );
    return res.data.data;
  },

  async update(
    id: string,
    payload: PartialApplicationPayload
  ): Promise<ApplicationDetail> {
    const res = await apiClient.patch<ApiResponse<ApplicationDetail>>(
      `/applications/${id}`,
      payload
    );
    return res.data.data;
  },

  async softDelete(id: string): Promise<void> {
    await apiClient.delete(`/applications/${id}`);
  },
};
