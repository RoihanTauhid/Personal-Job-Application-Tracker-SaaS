"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cvService } from "../services/cv.service";

export const CVS_QUERY_KEY = ["cvs"] as const;

export function useCvs() {
  return useQuery({
    queryKey: CVS_QUERY_KEY,
    queryFn: () => cvService.list(),
  });
}

export function useUploadCv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      label,
      file,
      onProgress,
    }: {
      label: string;
      file: File;
      onProgress?: (percent: number) => void;
    }) => cvService.upload(label, file, onProgress),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CVS_QUERY_KEY });
    },
  });
}

export function useDeleteCv() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cvService.remove(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CVS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["applications"] }),
        queryClient.invalidateQueries({ queryKey: ["application"] }),
      ]);
    },
  });
}
