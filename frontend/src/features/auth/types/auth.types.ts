export type UserRole = "user" | "admin";
export type AccountStatus = "active" | "suspended";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
  email_verified?: boolean;
  requires_verification?: boolean;
  plan_code?: string;
  plan_name?: string;
  created_at?: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifyOTPPayload {
  email: string;
  code: string;
}

export interface ResendOTPPayload {
  email: string;
}

export interface LoginResponseData {
  user: User;
}
