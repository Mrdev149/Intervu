import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 30000,
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/auth/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login:    (data) => api.post('/api/auth/login', data),
  me:       ()     => api.get('/api/auth/me'),
};

export const resumeAPI = {
  upload:    (formData, onProgress) =>
    api.post('/api/resume/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / e.total)),
    }),
  getStatus: (id) => api.get(`/api/resume/${id}/status`),
  getById:   (id) => api.get(`/api/resume/${id}`),
  list:      ()   => api.get('/api/resume'),
  delete:    (id) => api.delete(`/api/resume/${id}`),
};

export const interviewAPI = {
  create:         (data)      => api.post('/api/interview/create', data),
  start:          (id)        => api.post(`/api/interview/${id}/start`),
  getQuestion:    (id, idx)   => api.get(`/api/interview/${id}/question/${idx}`),
  submitAnswer:   (id, data)  => api.post(`/api/interview/${id}/answer`, data),
  submitAudio:    (id, form)  => api.post(`/api/interview/${id}/answer/audio`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000,
  }),
  complete:       (id)        => api.post(`/api/interview/${id}/complete`),
  getById:        (id)        => api.get(`/api/interview/${id}`),
  list:           (params)    => api.get('/api/interview', { params }),
  trackAntiCheat: (id, data)  => api.post(`/api/interview/${id}/anticheat`, data),
};

export const evaluationAPI = {
  getReport: (id) => api.get(`/api/evaluation/${id}/report`),
  getStats:  ()   => api.get('/api/evaluation/stats/overview'),
};

export const userAPI = {
  getProfile:    ()     => api.get('/api/user/profile'),
  updateProfile: (data) => api.patch('/api/user/profile', data),
};

export default api;
