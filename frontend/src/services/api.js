import axios from 'axios';

// Backend base URL configuration
const API = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: LocalStorage-la token irundha Bearer header-la automate-ah attach pannum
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

// Poll / voting API Calls
export const getPolls = () => API.get('/polls');
export const getPoll = (id) => API.get(`/polls/${id}`);
export const submitVote = (pollId, optionIds) =>
  API.post(`/polls/${pollId}/votes`, { optionIds });
export const getResults = (pollId) => API.get(`/polls/${pollId}/results`);

export default API;
