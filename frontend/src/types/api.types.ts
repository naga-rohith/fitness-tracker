/**
 * Standard response envelope every backend endpoint returns.
 * See backend/src/utils/response.ts.
 */
export interface ApiResponse<T> {
  status: 'success' | 'error';
  message?: string;
  data: T;
  error?: unknown;
}

export interface ApiErrorResponse {
  status: 'error';
  message: string;
  error?: Array<{ path: string; message: string }> | string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
}
