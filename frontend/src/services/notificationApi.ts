import { apiClient } from './apiClient';
import { NotificationItem } from '../types';

export const notificationApi = {
  getNotifications: async (unreadOnly: boolean = false, category?: string): Promise<NotificationItem[]> => {
    const params: any = { unread_only: unreadOnly };
    if (category && category !== 'ALL') {
      params.category = category;
    }
    const res = await apiClient.get<NotificationItem[]>('/notifications', { params });
    return res.data;
  },

  markAllAsRead: async () => {
    const res = await apiClient.post('/notifications/mark-read');
    return res.data;
  },

  markAsRead: async (id: number): Promise<NotificationItem> => {
    const res = await apiClient.patch<NotificationItem>(`/notifications/${id}/read`);
    return res.data;
  }
};
