import { apiRequest } from './http.js';

export const servicesApi = {
  list: (params) => apiRequest('/services', { params }).then((res) => res.data),
  create: (body) =>
    apiRequest('/services', { method: 'POST', body }).then((res) => res.data),
  update: (id, body) =>
    apiRequest(`/services/${id}`, { method: 'PATCH', body }).then((res) => res.data),
  remove: (id) => apiRequest(`/services/${id}`, { method: 'DELETE' }),
};
