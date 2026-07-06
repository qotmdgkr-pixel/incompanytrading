import client from './client';

export const notificationsApi = {
  getAll: () => client.get('/notifications').then((r) => r.data),
  getUnreadCount: () => client.get('/notifications/unread-count').then((r) => r.data),
  markAllRead: () => client.patch('/notifications/read-all').then((r) => r.data),
  getSettings: () => client.get('/me/notification-settings').then((r) => r.data),
  updateSettings: (dto: any) => client.patch('/me/notification-settings', dto).then((r) => r.data),
};
