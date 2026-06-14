import { api, unwrap } from './client';
import type {
  LoginResponse,
  RefreshResponse,
  RegisterResponse,
} from '@/types/auth.types';

export const authApi = {
  async login(payload: { email: string; password: string }) {
    const res = await api.post('/auth/login', payload);
    return unwrap<LoginResponse>(res);
  },

  async register(payload: { name: string; email: string; password: string }) {
    const res = await api.post('/auth/register', payload);
    return unwrap<RegisterResponse>(res);
  },

  async refresh(refreshToken: string) {
    const res = await api.post('/auth/refresh', { refreshToken });
    return unwrap<RefreshResponse>(res);
  },

  async logout(refreshToken: string) {
    const res = await api.post('/auth/logout', { refreshToken });
    return unwrap<null>(res);
  },
};
