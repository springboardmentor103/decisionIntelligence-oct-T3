import axios from 'axios';
import { clearAuthStorage, getStoredToken } from '../utils/storage';

// Endpoint paths include /api, so keep the base URL at the server origin.
const configuredBaseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
const API_BASE_URL = configuredBaseURL.replace(/\/+$/, '').replace(/(?:\/api)+$/i, '');

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const AUTH_ENDPOINTS = ['/api/auth/login', '/api/auth/register'];

API.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    const requestPath = new URL(
      config.url || '',
      config.baseURL || API.defaults.baseURL || window.location.origin
    ).pathname;
    const isPublicAuthRequest = AUTH_ENDPOINTS.includes(requestPath);

    if (isPublicAuthRequest) {
      delete config.headers.Authorization;
      delete config.headers.authorization;
    } else if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Centralised expired-session handling. Individual pages still show their own
// contextual errors, but every 401 now clears stale credentials exactly once.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthRequest = AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));

    if (status === 401 && !isAuthRequest) {
      clearAuthStorage();

      if (typeof window !== 'undefined') {
        const { pathname } = window.location;
        if (pathname !== '/login' && pathname !== '/register') {
          window.location.assign('/login');
        }
      }
    }

    return Promise.reject(error);
  }
);

// Auth API Calls
export const registerUser = (userData) => API.post('/api/auth/register', userData);
export const loginUser = (credentials) => API.post('/api/auth/login', credentials);

// Community & Category API Calls
export const fetchCategories = () => API.get('/api/communities/categories');

export const fetchCommunities = (category, search) => {
  const params = {};
  if (category && category !== 'All' && category !== 'all') params.category = category;
  if (search) params.search = search;
  return API.get('/api/communities', { params });
};

export const fetchCommunityById = (id) => API.get(`/api/communities/${id}`);
export const fetchCommunityDecisions = (id) => API.get(`/api/communities/${id}/decisions`);

// Decision & Results API Calls
export const fetchPublicDecisions = (category, search) => {
  const params = {};
  if (category && category !== 'All' && category !== 'all') params.category = category;
  if (search) params.search = search;
  return API.get('/api/decisions', { params });
};

export const createDecision = (decisionData) => API.post('/api/decisions', decisionData);

export const fetchDecisionResults = (decisionId) =>
  API.get(`/api/decisions/${decisionId}/results`);

/**
 * Accept a single id or an array and always send the canonical `optionIds`
 * payload. Previously some callers sent `optionId` and others `optionIds`,
 * which made multi-select voting behave inconsistently.
 */
export const castVote = (decisionId, optionIdOrIds) => {
  const optionIds = Array.isArray(optionIdOrIds)
    ? optionIdOrIds
    : [optionIdOrIds];
  return API.post(`/api/decisions/${decisionId}/vote`, { optionIds });
};

// Milestone 3 & 4: Analytics & Reporting API Calls (Surya Responsibility)
const buildAnalyticsParams = (filters = {}) => {
  const params = {};
  if (filters.range) params.range = filters.range;
  if (filters.category && filters.category !== 'All') params.category = filters.category;
  if (filters.status && filters.status !== 'ALL') params.status = filters.status;
  if (filters.sort) params.sort = filters.sort;
  return params;
};

export const fetchAnalyticsOverview = (filters = {}) =>
  API.get('/api/analytics/overview', { params: buildAnalyticsParams(filters) });

export const fetchDecisionAnalytics = (decisionId) =>
  API.get(`/api/analytics/decisions/${decisionId}`);

export const exportAnalyticsOverviewCsv = (filters = {}) =>
  API.get('/api/analytics/export/csv', {
    params: buildAnalyticsParams(filters),
    responseType: 'blob',
  });

export const exportDecisionAnalyticsCsv = (decisionId) =>
  API.get(`/api/analytics/decisions/${decisionId}/export/csv`, {
    responseType: 'blob',
  });

// Poll / voting API Calls
export const getPolls = () => API.get('/api/polls');
export const getPoll = (id) => API.get(`/api/polls/${id}`);

export const submitVote = (pollId, optionIds) =>
  API.post(`/api/polls/${pollId}/votes`, { optionIds });

export const getResults = (pollId) =>
  API.get(`/api/polls/${pollId}/results`);

// Notification API Calls
export const fetchNotifications = () =>
  API.get('/api/notifications');

export const markNotificationAsRead = (id) =>
  API.patch(`/api/notifications/${id}/read`);

export const markAllNotificationsAsRead = () =>
  API.patch('/api/notifications/read-all');

export const decisionService = {
  createDecision: (decisionData) => API.post('/api/decisions', decisionData),
  getPublicDecisions: fetchPublicDecisions,
};

export default API;
