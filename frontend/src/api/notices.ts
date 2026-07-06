import client from './client';

export const noticesApi = {
  getAll: () => client.get('/notices').then((r) => r.data),
  getBanners: () => client.get('/notices/banners').then((r) => r.data),
  getOne: (id: string) => client.get(`/notices/${id}`).then((r) => r.data),
  create: (dto: any) => client.post('/notices', dto).then((r) => r.data),
  update: (id: string, dto: any) => client.patch(`/notices/${id}`, dto).then((r) => r.data),
  remove: (id: string) => client.delete(`/notices/${id}`).then((r) => r.data),
};
