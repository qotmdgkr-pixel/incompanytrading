import client from './client';

export const metaApi = {
  getDivisions: () => client.get('/meta/divisions').then(r => r.data),
  getTeams: (divisionId?: string) =>
    client.get('/meta/teams', { params: divisionId ? { divisionId } : {} }).then(r => r.data),
};
