import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { queryClient } from '@/lib/queryClient';
import type { ApiResponse } from '@/types/api.types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

// ----- Bearer-token interceptor -----------------------------------------
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Track if we've already shown the "rate limited" toast in the last 60s so
 * the user doesn't get spammed with toasts during the storm. Window matches
 * the backend's `apiLimiter` window (60s in `rateLimitMiddleware.ts`).
 */
let rateLimitedAt: number | null = null;
const RATE_LIMIT_WINDOW_MS = 60_000;

/**
 * Hard-stop helper: nukes auth state, cancels every in-flight + queued query
 * in the React Query cache, and clears the cache itself. Called when a refresh
 * fails OR when we hit 429 storms — both indicate the only safe move is to
 * stop hammering the server.
 */
function bailOut(message?: string) {
  try {
    queryClient.cancelQueries();
    queryClient.clear();
  } catch {
    // ignore
  }
  useAuthStore.getState().clearSession();
  if (message) toast.error(message);
}

// ----- Refresh-on-401 queue ---------------------------------------------
let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

function subscribeRefresh(cb: (token: string | null) => void) {
  refreshQueue.push(cb);
}
function onRefreshed(token: string | null) {
  refreshQueue.forEach((cb) => cb(token));
  refreshQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };
    const status = error.response?.status;

    const isRefreshCall = originalRequest?.url?.includes('/auth/refresh');

    /* ------------------------------------------------------------------
     * 429 — circuit breaker.
     *
     * A storm means the page already fired a flood of parallel requests
     * (usually because of a stale token), so the safest move is to cancel
     * every in-flight query, clear the cache, and force a fresh login. We
     * also toast ONCE so the user understands why.
     * ----------------------------------------------------------------- */
    if (status === 429) {
      const now = Date.now();
      if (!rateLimitedAt || now - rateLimitedAt > RATE_LIMIT_WINDOW_MS) {
        rateLimitedAt = now;
        bailOut('Too many requests — please log in again in a minute.');
      }
      return Promise.reject(error);
    }

    if (status === 401 && originalRequest && !originalRequest._retry && !isRefreshCall) {
      const { refreshToken, setSession } = useAuthStore.getState();

      if (!refreshToken) {
        bailOut();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Wait for the in-flight refresh, then retry once
        return new Promise((resolve, reject) => {
          subscribeRefresh((newToken) => {
            if (!newToken) return reject(error);
            originalRequest._retry = true;
            originalRequest.headers!.Authorization = `Bearer ${newToken}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
        const payload = (data as ApiResponse<{ accessToken: string; refreshToken: string }>).data;
        setSession({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        });
        onRefreshed(payload.accessToken);
        originalRequest.headers!.Authorization = `Bearer ${payload.accessToken}`;
        return api(originalRequest);
      } catch (refreshErr) {
        // Refresh failed — kill every in-flight query so they don't all
        // bounce back through this branch and storm the server.
        onRefreshed(null);
        bailOut('Your session expired — please log in again.');
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    // Toast 5xx only — never spam 4xx (those are form errors handled inline)
    if (status && status >= 500) {
      toast.error(error.response?.data?.message ?? 'Something went wrong on the server.');
    }

    return Promise.reject(error);
  },
);

// ----- Helper: peel { status, message, data } -> data --------------------
export function unwrap<T>(response: AxiosResponse<ApiResponse<T>>): T {
  return response.data.data;
}
