import { apiClient } from "@/lib/api/axios";
import type { ApiResponse } from "@/types/api";
import type {
  LoginPayload,
  LoginResponseData,
  RegisterPayload,
  ResendOTPPayload,
  User,
  VerifyOTPPayload,
} from "../types/auth.types";

export const authService = {
  async register(payload: RegisterPayload): Promise<User> {
    const res = await apiClient.post<ApiResponse<User>>(
      "/auth/register",
      payload
    );
    return res.data.data;
  },

  async verifyOTP(payload: VerifyOTPPayload): Promise<void> {
    await apiClient.post("/auth/verify-otp", payload);
  },

  async resendOTP(payload: ResendOTPPayload): Promise<void> {
    await apiClient.post("/auth/resend-otp", payload);
  },

  async login(payload: LoginPayload): Promise<LoginResponseData> {
    const res = await apiClient.post<ApiResponse<LoginResponseData>>(
      "/auth/login",
      payload
    );
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/auth/logout");
  },

  async getCurrentUser(): Promise<User> {
    const res = await apiClient.get<ApiResponse<User>>("/users/me");
    return res.data.data;
  },
};
