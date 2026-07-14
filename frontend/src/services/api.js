import axios from 'axios';

// Ensure the backend URL handles CORS via FastAPI setup
const API_URL = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses and token refresh logic
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // If it's a 401, not a retry, we have a refresh token, and it's NOT a login/refresh request
    if (
      error.response?.status === 401 && 
      !originalRequest._retry &&
      !originalRequest.url.includes('/auth/login') &&
      !originalRequest.url.includes('/auth/refresh-token')
    ) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const res = await axios.post(`${API_URL}/auth/refresh-token`, { refresh_token: refreshToken });
          const newAccessToken = res.data.access_token;
          const newRefreshToken = res.data.refresh_token;

          localStorage.setItem('access_token', newAccessToken);
          localStorage.setItem('refresh_token', newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest); // Retry original request
        }
      } catch (refreshError) {
        // Refresh failed, logout
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/me'),
};

// Complaints
export const complaintsAPI = {
  analyze: (formData) => api.post('/complaints/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  submit: (formData) => api.post('/complaints/create', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  myComplaints: (params) => api.get('/complaints/my-complaints', { params }),
  get: (id) => api.get(`/complaints/${id}`),
  timeline: (id) => api.get(`/complaints/${id}/timeline`),
  delete: (id) => api.delete(`/complaints/${id}`),
};

// Department Officer
export const departmentsAPI = {
  getStats: () => api.get('/department/overview/dashboard-stats'),
  listComplaints: (params) => api.get('/department/overview/complaints', { params }),
  assignComplaint: (id, data) => api.put(`/department/overview/complaints/${id}/assign`, data),
  updateStatus: (id, data) => api.put(`/department/overview/complaints/${id}/status`, data),
  getHeatmap: () => api.get('/department/overview/heatmap'),
  getTasks: (params) => api.get('/department/tasks', { params }),
  updateTaskStatus: (id, data) => api.put(`/department/tasks/${id}/update-status`, data),
};

// Admin
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  getDepartments: () => api.get('/admin/departments'),
  toggleUserStatus: (id) => api.patch(`/admin/users/${id}/toggle-status`),
  createStaff: (data) => api.post('/admin/users/department', data),
  updateComplaint: (id, data) => api.patch(`/admin/complaints/${id}`, data)
};
// Notifications
export const notificationsAPI = {
  list: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/read/${id}`),
};

export default api;
