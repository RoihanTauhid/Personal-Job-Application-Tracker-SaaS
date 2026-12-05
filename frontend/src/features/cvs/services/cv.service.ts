import { apiClient } from "@/lib/api/axios";
import type { ApiResponse } from "@/types/api";
import type { CVItem } from "../types/cv.types";

export const cvService = {
  async list(): Promise<CVItem[]> {
    const res = await apiClient.get<ApiResponse<CVItem[]>>("/cvs");
    return res.data.data;
  },

  async upload(
    label: string,
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<CVItem> {
    const formData = new FormData();
    formData.append("label", label.trim());
    formData.append("file", file);

    const res = await apiClient.post<ApiResponse<CVItem>>("/cvs", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return res.data.data;
  },

  async download(cv: CVItem): Promise<void> {
    const res = await apiClient.get<Blob>(`/cvs/${cv.id}/download`, {
      responseType: "blob",
    });

    const blobUrl = URL.createObjectURL(res.data);
    try {
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = cv.original_filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/cvs/${id}`);
  },
};
