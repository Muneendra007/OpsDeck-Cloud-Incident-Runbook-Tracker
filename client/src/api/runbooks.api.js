import { apiRequest } from './http.js';

export const runbooksApi = {
  list: (params) => apiRequest('/runbooks', { params }).then((res) => res.data),
  create: (body) =>
    apiRequest('/runbooks', { method: 'POST', body }).then((res) => res.data),
  update: (id, body) =>
    apiRequest(`/runbooks/${id}`, { method: 'PATCH', body }).then((res) => res.data),
  remove: (id) => apiRequest(`/runbooks/${id}`, { method: 'DELETE' }),
};
