"use client";

import { useQuery } from "@tanstack/react-query";
import { saasService } from "../services/saas.service";

export const PUBLIC_PLANS_QUERY_KEY = ["public-plans"] as const;
export const USER_FEATURES_QUERY_KEY = ["user-features"] as const;
export const MY_SUBSCRIPTION_QUERY_KEY = ["my-subscription"] as const;

export function usePublicPlans() {
  return useQuery({
    queryKey: PUBLIC_PLANS_QUERY_KEY,
    queryFn: () => saasService.getPublicPlans(),
    staleTime: 60 * 1000,
  });
}

export function useUserFeatures(enabled = true) {
  return useQuery({
    queryKey: USER_FEATURES_QUERY_KEY,
    queryFn: () => saasService.getUserFeatures(),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useMySubscription(enabled = true) {
  return useQuery({
    queryKey: MY_SUBSCRIPTION_QUERY_KEY,
    queryFn: () => saasService.getMySubscription(),
    enabled,
    staleTime: 60 * 1000,
  });
}
