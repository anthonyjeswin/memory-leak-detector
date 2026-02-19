import axios from 'axios';
import { auth } from './firebase';

// Create axios instance with base URL
const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    async (config) => {
        const user = auth.currentUser;
        if (user) {
            const token = await user.getIdToken();
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Handle unauthorized - redirect to login
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Project API calls
export const projectsApi = {
    getAll: () => api.get('/projects'),
    getById: (id) => api.get(`/projects/${id}`),
    create: (data) => api.post('/projects', data),
    update: (id, data) => api.put(`/projects/${id}`, data),
    delete: (id) => api.delete(`/projects/${id}`),
};

// Metrics API calls
export const metricsApi = {
    send: (data) => api.post('/metrics', data),
    getByProject: (projectId, params) => api.get(`/metrics/${projectId}`, { params }),
};

// Analysis API calls
export const analysisApi = {
    getByProject: (projectId) => api.get(`/analysis/${projectId}`),
};

// Alerts API calls
export const alertsApi = {
    getByProject: (projectId) => api.get(`/alerts/${projectId}`),
    create: (data) => api.post('/alerts', data),
    acknowledge: (id) => api.put(`/alerts/${id}/acknowledge`),
    delete: (id) => api.delete(`/alerts/${id}`),
};

// Reports API calls
export const reportsApi = {
    getByProject: (projectId) => api.get(`/reports/${projectId}`),
    generate: (projectId, data) => api.post(`/reports/${projectId}/generate`, data),
    download: (reportId) => api.get(`/reports/download/${reportId}`, { responseType: 'blob' }),
};

export default api;
