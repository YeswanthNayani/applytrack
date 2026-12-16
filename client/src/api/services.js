import api from './client.js';

// Thin wrappers so components never build URLs by hand.
// Each one returns just the useful part of the response.

export const authApi = {
  register: (body) => api.post('/auth/register', body).then((r) => r.data.data),
  login: (body) => api.post('/auth/login', body).then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data.user),
};

export const applicationsApi = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data), // { data, pagination }
  create: (body) => api.post('/applications', body).then((r) => r.data.data),
  update: (id, body) => api.patch(`/applications/${id}`, body).then((r) => r.data.data),
  remove: (id) => api.delete(`/applications/${id}`),
};

export const statsApi = {
  get: () => api.get('/stats').then((r) => r.data.data),
};
