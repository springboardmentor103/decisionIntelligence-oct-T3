import axios from 'axios';

// Backend base URL configuration
const API = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth API Calls
export const registerUser = (userData) => API.post('/auth/register', userData);
export const loginUser = (credentials) => API.post('/auth/login', credentials);

// Community & Category API Calls (Mohan Dependency Integration)
export const fetchCategories = () => API.get('/communities/categories');
export const fetchCommunities = (category, search) => {
  const params = {};
  if (category && category !== 'All' && category !== 'all') params.category = category;
  if (search) params.search = search;
  return API.get('/communities', { params });
};
export const fetchCommunityById = (id) => API.get(`/communities/${id}`);
export const fetchCommunityDecisions = (id) => API.get(`/communities/${id}/decisions`);

// Decision & Results API Calls (Surya Responsibility & Bhanu Dependency Integration)
export const fetchPublicDecisions = (category, search) => {
  const params = {};
  if (category && category !== 'All' && category !== 'all') params.category = category;
  if (search) params.search = search;
  return API.get('/decisions', { params });
};

export const createDecision = (decisionData) => API.post('/decisions', decisionData);

export const fetchDecisionResults = (decisionId) => API.get(`/decisions/${decisionId}/results`);

export const castVote = (decisionId, optionId, userEmail) =>
  API.post(`/decisions/${decisionId}/vote`, { optionId, userEmail });

// Poll / voting API Calls
export const getPolls = () => API.get('/polls');
export const getPoll = (id) => API.get(`/polls/${id}`);
export const submitVote = (pollId, optionIds) =>
  API.post(`/polls/${pollId}/votes`, { optionIds });
export const getResults = (pollId) => API.get(`/polls/${pollId}/results`);

export const decisionService = {
  createDecision: (decisionData) => API.post('/decisions', decisionData),
  getPublicDecisions: fetchPublicDecisions,
};

export default API;
