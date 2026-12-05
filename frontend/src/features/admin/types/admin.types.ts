import type { FeatureAvailabilityStatus } from "@/features/saas/types/saas.types";
import type { AccountStatus, UserRole } from "@/features/auth/types/auth.types";
import type { PaginationMeta } from "@/types/api";

export interface AdminRecentUserDTO {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
  plan_code: string;
  plan_name: string;
  created_at: string;
}

export interface AdminRecentPaymentDTO {
  id: string;
  user_email: string;
  payment_gateway: string | null;
  external_transaction_id: string | null;
  amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface AdminDashboardDTO {
  total_users: number;
  active_users: number;
  suspended_users: number;
  total_admins: number;
  free_plan_users: number;
  pro_plan_users: number;
  active_subscriptions: number;
  monthly_revenue: number;
  total_revenue: number;
  total_applications: number;
  total_cvs: number;
  active_features: number;
  under_development_features: number;
  coming_soon_features: number;
  disabled_features: number;
  recent_users: AdminRecentUserDTO[];
  recent_payments: AdminRecentPaymentDTO[];
}

export interface AdminUserRowDTO {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
  suspended_reason: string | null;
  plan_code: string;
  plan_name: string;
  subscription_status: string;
  applications_count: number;
  cvs_count: number;
  created_at: string;
}

export interface AdminUserSubscriptionDTO {
  id: string;
  plan_id: string;
  plan_code: string;
  plan_name: string;
  status: string;
  started_at: string;
  expires_at: string | null;
  auto_renew: boolean;
}

export interface AdminUserDetailDTO {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
  active_applications_count: number;
  trashed_applications_count: number;
  cvs_count: number;
  subscriptions: AdminUserSubscriptionDTO[];
  payments: AdminRecentPaymentDTO[];
}

export interface PlanFeatureAssignmentDTO {
  feature_code: string;
  feature_name: string;
  availability_status: FeatureAvailabilityStatus;
  is_enabled: boolean;
  usage_limit: number | null;
}

export interface AdminPlanDTO {
  id: string;
  name: string;
  code: string;
  description: string | null;
  price: number;
  billing_period: "free" | "monthly" | "yearly";
  max_active_applications: number | null;
  max_cvs: number | null;
  ai_monthly_quota: number;
  is_active: boolean;
  subscribers_count: number;
  features: PlanFeatureAssignmentDTO[];
  created_at: string;
  updated_at: string;
}

export interface AdminFeatureDTO {
  id: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  availability_status: FeatureAvailabilityStatus;
  is_visible: boolean;
  allowed_plans: string[];
  updated_at: string;
}

export interface AdminSubscriptionRowDTO {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  plan_id: string;
  plan_code: string;
  plan_name: string;
  price: number;
  status: string;
  started_at: string;
  expires_at: string | null;
  auto_renew: boolean;
  created_at: string;
}

export interface AdminPaymentRowDTO {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  subscription_id: string | null;
  plan_name: string;
  payment_gateway: string | null;
  external_transaction_id: string | null;
  amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface AdminAnalyticsDTO {
  total_users: number;
  paid_users: number;
  free_to_pro_rate: number;
  total_revenue: number;
  active_subscriptions: number;
  plan_breakdown: { plan_code: string; plan_name: string; users: number }[];
  daily_signups: { date: string; count: number }[];
  monthly_revenue: { month: string; revenue: number }[];
}

export interface SystemSettingDTO {
  key: string;
  value: string;
  updated_at: string;
}

export interface ActivityLogDTO {
  id: string;
  admin_user_id: string;
  admin_email: string;
  admin_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: string | null;
  new_values: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface AdminPaginated<T> {
  data: T[];
  meta: PaginationMeta;
}
