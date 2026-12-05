export type FeatureAvailabilityStatus =
  | "Active"
  | "Under Development"
  | "Coming Soon"
  | "Disabled";

export interface PlanFeatureDTO {
  code: string;
  name: string;
  description: string | null;
  category: string;
  availability_status: FeatureAvailabilityStatus;
  is_visible: boolean;
  is_enabled: boolean;
  usage_limit: number | null;
}

export interface PlanDTO {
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
  features: PlanFeatureDTO[];
}

export interface UserFeatureDTO {
  code: string;
  name: string;
  description: string | null;
  category: string;
  availability_status: FeatureAvailabilityStatus;
  is_visible: boolean;
  allowed_plans: string[];
  plan_enabled: boolean;
  usage_limit: number | null;
  can_access: boolean;
}

export interface MyPaymentDTO {
  id: string;
  payment_gateway: string | null;
  external_transaction_id: string | null;
  amount: number;
  status: "Pending" | "Paid" | "Failed" | "Expired" | "Refunded";
  paid_at: string | null;
  created_at: string;
}

export interface MySubscriptionDTO {
  subscription_id: string | null;
  plan_id: string | null;
  plan_code: string;
  plan_name: string;
  price: number;
  billing_period: string;
  max_active_applications: number | null;
  max_cvs: number | null;
  ai_monthly_quota: number;
  status: string;
  started_at: string | null;
  expires_at: string | null;
  auto_renew: boolean;
  payments: MyPaymentDTO[];
}
