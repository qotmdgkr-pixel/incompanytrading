import client from './client';

export const reviewsApi = {
  create: (dto: { listingId: string; rating: number; tags?: string[]; comment?: string }) =>
    client.post('/reviews', dto).then((r) => r.data),
  getByUser: (userId: string) => client.get(`/users/${userId}/reviews`).then((r) => r.data),
  getRating: (userId: string) => client.get(`/users/${userId}/rating`).then((r) => r.data),
  getReceived: () => client.get('/me/reviews/received').then((r) => r.data),
  getWritten: () => client.get('/me/reviews/written').then((r) => r.data),
};
