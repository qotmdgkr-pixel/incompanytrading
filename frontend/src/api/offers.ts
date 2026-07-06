import client from './client';

export const offersApi = {
  create: (listingId: string, price: number, message?: string) =>
    client.post(`/listings/${listingId}/offers`, { price, message }).then((r) => r.data),
  getByListing: (listingId: string) =>
    client.get(`/listings/${listingId}/offers`).then((r) => r.data),
  getMyOffers: () => client.get('/me/offers').then((r) => r.data),
  respond: (offerId: string, status: 'accepted' | 'rejected') =>
    client.patch(`/offers/${offerId}`, { status }).then((r) => r.data),
  cancel: (offerId: string) => client.delete(`/offers/${offerId}`),
};
