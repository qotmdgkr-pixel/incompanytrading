import client from './client';

export const chatApi = {
  createRoom: (listingId: string) => client.post('/chat/rooms', { listingId }).then(r => r.data),
  getRooms: () => client.get('/chat/rooms').then(r => r.data),
  getMessages: (roomId: string) => client.get(`/chat/rooms/${roomId}/messages`).then(r => r.data),
  uploadImage: (roomId: string, file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    return client.post(`/chat/rooms/${roomId}/images`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data);
  },
  leaveRoom: (roomId: string) => client.delete(`/chat/rooms/${roomId}`),
};
