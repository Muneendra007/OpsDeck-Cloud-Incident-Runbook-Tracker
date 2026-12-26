import { apiRequest } from './http.js';

export const incidentsApi = {
  getStats: () => apiRequest('/incidents/stats').then((res) => res.data),
  list: (params) => apiRequest('/incidents', { params }),
  getById: (id) => apiRequest(`/incidents/${id}`).then((res) => res.data),
  create: (body) =>
    apiRequest('/incidents', { method: 'POST', body }).then((res) => res.data),
  update: (id, body) =>
    apiRequest(`/incidents/${id}`, { method: 'PATCH', body }).then((res) => res.data),
  transitionStatus: (id, body) =>
    apiRequest(`/incidents/${id}/status`, { method: 'PATCH', body }).then((res) => res.data),
  addTimelineNote: (id, message) =>
    apiRequest(`/incidents/${id}/timeline`, { method: 'POST', body: { message } }).then(
      (res) => res.data
    ),
  remove: (id) => apiRequest(`/incidents/${id}`, { method: 'DELETE' }),
};
