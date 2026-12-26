import { apiRequest } from './http.js';

export const authApi = {
  login: (credentials) =>
    apiRequest('/auth/login', { method: 'POST', body: credentials }).then((res) => res.data),
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: payload }).then((res) => res.data),
  getMe: () => apiRequest('/auth/me').then((res) => res.data.user),
  listResponders: () => apiRequest('/auth/responders').then((res) => res.data),
};
