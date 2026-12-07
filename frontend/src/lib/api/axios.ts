import axios, { type InternalAxiosRequestConfig } from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let inMemoryCsrfToken: string | null = null;
let refreshPromise: Promise<void> | null = null;
let csrfPromise: Promise<string | null> | null = null;

function readCsrfFromCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrf_token="));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

async function ensureCsrfToken(): Promise<string | null> {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  const cookieToken = readCsrfFromCookie();
  if (cookieToken) {
    inMemoryCsrfToken = cookieToken;
    return cookieToken;
  }
  if (!csrfPromise) {
    csrfPromise = apiClient
      .get<{ success: boolean; data: { csrf_token: string } }>("/auth/csrf")
      .then((res) => {
        const token = res.data?.data?.csrf_token ?? readCsrfFromCookie();
        if (token) inMemoryCsrfToken = token;
        return token;
      })
      .catch(() => null)
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

export function clearClientCsrfToken(): void {
  inMemoryCsrfToken = null;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

const MUTATING_METHODS = new Set(["post", "put", "patch", "delete"]);

apiClient.interceptors.request.use(async (config) => {
  const method = (config.method || "get").toLowerCase();
  const url = config.url || "";

  if (
    MUTATING_METHODS.has(method) &&
    !url.endsWith("/auth/login") &&
    !url.endsWith("/auth/register") &&
    !url.endsWith("/auth/verify-otp") &&
    !url.endsWith("/auth/resend-otp")
  ) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers.set("X-CSRF-Token", token);
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const headerCsrf = response.headers?.["x-csrf-token"];
    if (typeof headerCsrf === "string" && headerCsrf.length > 0) {
      inMemoryCsrfToken = headerCsrf;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    const isAuthEndpoint =
      url.endsWith("/auth/login") ||
      url.endsWith("/auth/register") ||
      url.endsWith("/auth/refresh") ||
      url.endsWith("/auth/logout");

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = apiClient
            .post("/auth/refresh")
            .then(() => undefined)
            .finally(() => {
              refreshPromise = null;
            });
        }
        await refreshPromise;
        return apiClient(originalRequest);
      } catch (refreshError) {
        clearClientCsrfToken();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
