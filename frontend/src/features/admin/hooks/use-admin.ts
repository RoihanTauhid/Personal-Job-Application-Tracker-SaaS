"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PUBLIC_PLANS_QUERY_KEY,
  USER_FEATURES_QUERY_KEY,
} from "@/features/saas/hooks/use-saas";
import type { FeatureAvailabilityStatus } from "@/features/saas/types/saas.types";
import { adminService } from "../services/admin.service";

export function useAdminDashboard() {
  return useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => adminService.getDashboard(),
  });
}

export function useAdminUsers(params: {
  search?: string;
  role?: string;
  status?: string;
  plan_code?: string;
  page?: number;
}) {
  return useQuery({
    queryKey: ["admin", "users", params],
    queryFn: () => adminService.listUsers({ ...params, limit: 20 }),
  });
}

export function useAdminUserDetail(id: string) {
  return useQuery({
    queryKey: ["admin", "users", id],
    queryFn: () => adminService.getUserDetail(id),
    enabled: Boolean(id),
  });
}

export function useUpdateAdminUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      account_status,
      suspended_reason,
    }: {
      id: string;
      account_status: "active" | "suspended";
      suspended_reason?: string;
    }) => adminService.updateUserStatus(id, { account_status, suspended_reason }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "users"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useDeleteAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteUser(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "users"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useAdminPlans() {
  return useQuery({
    queryKey: ["admin", "plans"],
    queryFn: () => adminService.listPlans(),
  });
}

export function useCreateAdminPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminService.createPlan,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
      void qc.invalidateQueries({ queryKey: PUBLIC_PLANS_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useUpdateAdminPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof adminService.updatePlan>[1];
    }) => adminService.updatePlan(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
      void qc.invalidateQueries({ queryKey: PUBLIC_PLANS_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useUpdateAdminPlanFeatures() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      features,
    }: {
      id: string;
      features: { feature_code: string; is_enabled: boolean; usage_limit: number | null }[];
    }) => adminService.updatePlanFeatures(id, features),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
      void qc.invalidateQueries({ queryKey: ["admin", "features"] });
      void qc.invalidateQueries({ queryKey: PUBLIC_PLANS_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: USER_FEATURES_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useAdminFeatures() {
  return useQuery({
    queryKey: ["admin", "features"],
    queryFn: () => adminService.listFeatures(),
  });
}

export function useUpdateAdminFeature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      code,
      availability_status,
      is_visible,
    }: {
      code: string;
      availability_status: FeatureAvailabilityStatus;
      is_visible?: boolean;
    }) =>
      adminService.updateFeature(code, { availability_status, is_visible }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "features"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      void qc.invalidateQueries({ queryKey: PUBLIC_PLANS_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: USER_FEATURES_QUERY_KEY });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useAdminSubscriptions(params: {
  search?: string;
  status?: string;
  plan_code?: string;
  page?: number;
}) {
  return useQuery({
    queryKey: ["admin", "subscriptions", params],
    queryFn: () => adminService.listSubscriptions({ ...params, limit: 20 }),
  });
}

export function useUpdateAdminSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      plan_id,
      auto_renew,
    }: {
      id: string;
      status: string;
      plan_id?: string;
      auto_renew?: boolean;
    }) => adminService.updateSubscription(id, { status, plan_id, auto_renew }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "subscriptions"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useAdminPayments(params: {
  search?: string;
  status?: string;
  page?: number;
}) {
  return useQuery({
    queryKey: ["admin", "payments", params],
    queryFn: () => adminService.listPayments({ ...params, limit: 20 }),
  });
}

export function useAdminAnalytics() {
  return useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: () => adminService.getAnalytics(),
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => adminService.listSettings(),
  });
}

export function useUpdateAdminSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: Record<string, string>) =>
      adminService.updateSettings(settings),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "settings"] });
      void qc.invalidateQueries({ queryKey: ["admin", "activity-logs"] });
    },
  });
}

export function useAdminActivityLogs(params: {
  search?: string;
  entity_type?: string;
  page?: number;
}) {
  return useQuery({
    queryKey: ["admin", "activity-logs", params],
    queryFn: () => adminService.listActivityLogs({ ...params, limit: 25 }),
  });
}
