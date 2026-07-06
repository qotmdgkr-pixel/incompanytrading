import client from './client';

export const savedLocationsApi = {
  getAll: () => client.get('/me/saved-locations').then((r) => r.data),
  create: (name: string) => client.post('/me/saved-locations', { name }).then((r) => r.data),
  remove: (id: string) => client.delete(`/me/saved-locations/${id}`),
};
