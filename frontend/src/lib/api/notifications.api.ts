import { api, unwrap } from './client';
import type { Notification } from '@/types/notification.types';

export const notificationsApi = {
  async list(params?: { unread?: boolean; page?: number; limit?: number }) {
    const res = await api.get('/notifications', { params });
    return unwrap<{ notifications: Notification[]; total: number }>(res);
  },

  async getUnreadCount() {
    const res = await api.get('/notifications/unread-count');
    return unwrap<{ count: number }>(res).count;
  },

  async markRead(id: string) {
    const res = await api.patch(`/notifications/${id}/read`);
    return unwrap<{ id: string }>(res);
  },

  async markAllRead() {
    const res = await api.patch('/notifications/read-all');
    return unwrap<{ updated: number }>(res);
  },

  async remove(id: string) {
    const res = await api.delete(`/notifications/${id}`);
    return unwrap<{ id: string }>(res);
  },
};
