import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor – attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor – handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  health: () => api.get('/auth/health'),
};

// ─── Files ───────────────────────────────────────────────────────────────────
export const fileApi = {
  upload: (formData, onProgress) =>
    api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
    }),
  list: (params) => api.get('/files', { params }),
  download: (id) => api.get(`/files/${id}/download`, { responseType: 'blob' }),
  preview: (id) => api.get(`/files/${id}/preview`, { responseType: 'blob' }),
  delete: (id) => api.delete(`/files/${id}`),
  share: (data) => api.post('/files/share', data),
  getShares: (id) => api.get(`/files/${id}/shares`),
  revokeShare: (shareId) => api.delete(`/files/share/${shareId}`),
  getSharedInfo: (token) => api.get(`/files/shared/${token}/info`),
  downloadShared: (token) => api.get(`/files/shared/${token}/download`, { responseType: 'blob' }),
};

// ─── Admin ───────────────────────────────────────────────────────────────────
export const adminApi = {
  getUsers: (params) => api.get('/admin/users', { params }),
  getUserById: (id) => api.get(`/admin/users/${id}`),
  updateRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
  toggleStatus: (id) => api.patch(`/admin/users/${id}/toggle-status`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getLogs: (params) => api.get('/admin/logs', { params }),
};

// ─── Users ───────────────────────────────────────────────────────────────────
export const userApi = {
  me: () => api.get('/users/me'),
};

export default api;
