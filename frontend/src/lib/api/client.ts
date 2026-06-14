import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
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

    // Hard log out on a refresh failure
    const isRefreshCall = originalRequest?.url?.includes('/auth/refresh');

    if (status === 401 && originalRequest && !originalRequest._retry && !isRefreshCall) {
      const { refreshToken, clearSession, setSession } = useAuthStore.getState();

      if (!refreshToken) {
        clearSession();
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
        onRefreshed(null);
        clearSession();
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
