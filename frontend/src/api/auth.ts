import client from './client';

export const authApi = {
  register: (data: any) => client.post('/auth/register', data).then(r => r.data),
  login: (data: any) => client.post('/auth/login', data).then(r => r.data),
  logout: () => client.post('/auth/logout').then(r => r.data),
  getBiometricToken: () => client.post('/auth/biometric-token').then(r => r.data),
  biometricLogin: (token: string) =>
    client.post('/auth/biometric-login', { biometricToken: token }).then(r => r.data),
  getMe: () => client.get('/me').then(r => r.data),
  updateMe: (data: any) => client.patch('/me', data).then(r => r.data),
};
