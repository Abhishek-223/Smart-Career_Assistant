import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
};

export const testAPI = {
  createTest: (testData) => api.post('/tests/create', testData),
  startTest: (testId) => api.post(`/tests/${testId}/start`),
  submitTest: (submissionData) => api.post('/tests/submit', submissionData),
  getTestHistory: () => api.get('/tests/history'),
};

export const resumeAPI = {
  reviewResume: (formData) => api.post('/resume/review', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  getResumeHistory: () => api.get('/resume/history'),
  getResumeReview: (id) => api.get(`/resume/${id}`),
};

export default api;
