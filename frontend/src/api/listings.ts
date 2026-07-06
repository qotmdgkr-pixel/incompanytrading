import client from './client';

export const listingsApi = {
  getAll: (params?: any) => client.get('/listings', { params }).then(r => r.data),
  getPopular: () => client.get('/listings/popular').then(r => r.data),
  getOne: (id: string) => client.get(`/listings/${id}`).then(r => r.data),
  create: (formData: FormData) =>
    client.post('/listings', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data),
  update: (id: string, data: any) => client.patch(`/listings/${id}`, data).then(r => r.data),
  changeStatus: (id: string, status: string) =>
    client.patch(`/listings/${id}/status`, { status }).then(r => r.data),
  remove: (id: string) => client.delete(`/listings/${id}`),
  toggleFavorite: (id: string) => client.post(`/listings/${id}/favorites`).then(r => r.data),
  getFavorites: () => client.get('/me/favorites').then(r => r.data),
  getMyListings: (params?: any) => client.get('/listings', { params }).then(r => r.data),
  bump: (id: string) => client.post(`/listings/${id}/bump`).then(r => r.data),
  getBumpStatus: (id: string) => client.get(`/listings/${id}/bump-status`).then(r => r.data),
  recordView: (id: string) => client.post(`/listings/${id}/view`).catch(() => {}),
};
