import client from './client';

export const adminApi = {
  getUsers: (keyword?: string) => client.get('/admin/users', { params: { keyword } }).then((r) => r.data),
  updateUserStatus: (id: string, status: string) => client.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  toggleAdmin: (id: string, isAdmin: boolean) => client.patch(`/admin/users/${id}/admin`, { isAdmin }).then((r) => r.data),
  getListings: (keyword?: string, status?: string) => client.get('/admin/listings', { params: { keyword, status } }).then((r) => r.data),
  deleteListing: (id: string) => client.delete(`/admin/listings/${id}`).then((r) => r.data),
  updateListingStatus: (id: string, status: string) => client.patch(`/admin/listings/${id}/status`, { status }).then((r) => r.data),
  getReports: (status?: string) => client.get('/admin/reports', { params: { status } }).then((r) => r.data),
  resolveReport: (id: string, status: 'approved' | 'rejected', adminNote?: string) =>
    client.patch(`/admin/reports/${id}`, { status, adminNote }).then((r) => r.data),
  getStatsOverview: () => client.get('/admin/stats/overview').then((r) => r.data),
  getStatsCategories: () => client.get('/admin/stats/categories').then((r) => r.data),
  getStatsDaily: () => client.get('/admin/stats/daily').then((r) => r.data),
};
