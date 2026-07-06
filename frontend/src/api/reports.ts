import client from './client';

export const reportsApi = {
  create: (dto: { targetType: string; targetId: string; reason: string; detail?: string }) =>
    client.post('/reports', dto).then((r) => r.data),
};
