import { apiClient } from "@/lib/api/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  TrashApplicationItem,
  TrashQueryParams,
} from "../types/trash.types";

export const trashService = {
  async list(
    params: TrashQueryParams
  ): Promise<PaginatedResponse<TrashApplicationItem>> {
    const query: Record<string, string | number> = {
      page: params.page,
      limit: params.limit,
    };
    if (params.search) query.search = params.search;

    const res = await apiClient.get<PaginatedResponse<TrashApplicationItem>>(
      "/applications/trash",
      { params: query }
    );
    return res.data;
  },

  async restore(id: string): Promise<void> {
    await apiClient.post(`/applications/${id}/restore`);
  },

  async permanentDelete(id: string): Promise<void> {
    await apiClient.delete(`/applications/${id}/permanent`);
  },
};
