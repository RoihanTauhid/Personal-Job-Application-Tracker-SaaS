"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { trashService } from "../services/trash.service";
import type { TrashQueryParams } from "../types/trash.types";

export function useTrash(params: TrashQueryParams) {
  return useQuery({
    queryKey: ["trash", params],
    queryFn: () => trashService.list(params),
  });
}

export function useRestoreApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => trashService.restore(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["trash"] }),
        queryClient.invalidateQueries({ queryKey: ["applications"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    },
  });
}

export function usePermanentDeleteApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => trashService.permanentDelete(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["trash"] });
    },
  });
}
