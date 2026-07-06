import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
} from '@simplewebauthn/browser';
import client from './client';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const webAuthnApi = {
  isSupported: () => browserSupportsWebAuthn(),

  isPlatformAvailable: () => platformAuthenticatorIsAvailable(),

  /** Face ID / Touch ID 등록 (로그인 상태 필요) */
  async register(deviceName?: string) {
    const options = await client.get('/webauthn/register/options').then(r => r.data);
    const response = await startRegistration(options);
    return client.post('/webauthn/register', { response, deviceName }).then(r => r.data);
  },

  /** Face ID / Touch ID 로그인 (비로그인 상태) */
  async login(email?: string) {
    const params = email ? `?email=${encodeURIComponent(email)}` : '';
    const options = await client.get(`/webauthn/login/options${params}`).then(r => r.data);
    const response = await startAuthentication(options);
    return client.post('/webauthn/login', { response, email }).then(r => r.data);
  },

  getCredentials: () => client.get('/webauthn/credentials').then(r => r.data),

  removeCredential: (id: string) => client.delete(`/webauthn/credentials/${id}`),
};
