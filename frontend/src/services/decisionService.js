import API from './api';
import { getStoredToken } from '../utils/storage';

const getAuthHeaders = () => {
  const token = getStoredToken();
  if (!token) {
    throw new Error('You must be signed in to access decisions.');
  }
  return { Authorization: `Bearer ${token}` };
};

const decisionService = {
  createDecision: async (decisionData) => {
    const payload = {
      title: decisionData.title,
      description: decisionData.description,
      communityId: decisionData.communityId || null,
      category: decisionData.category,
      visibility: decisionData.visibility || 'PUBLIC',
      choiceType: decisionData.choiceType || 'SINGLE',
      deadline: decisionData.deadline,
      options: (decisionData.options || []).map((option) => ({
        optionText: option.optionText || option.text,
      })),
    };

    const response = await API.post('/api/decisions', payload, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  addOption: async (decisionId, optionText) => {
    const payload = {
      optionText: optionText,
      decisionId: decisionId
    };

    const response = await API.post('/api/options', payload, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  createDecisionWithOptions: async (decisionData, optionsList) => {
    return decisionService.createDecision({
      ...decisionData,
      options: optionsList.map((text) => ({ optionText: text.trim() })),
    });
  },

  getDecisions: async () => {
    const response = await API.get('/api/decisions', {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getDecisionById: async (id) => {
    const response = await API.get(`/api/decisions/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  updateDecision: async (id, decisionData) => {
    const response = await API.put(`/api/decisions/${id}`, decisionData, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  deleteDecision: async (id) => {
    const response = await API.delete(`/api/decisions/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getOptionsByDecision: async (decisionId) => {
    const response = await API.get(`/api/options/decision/${decisionId}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  castVote: async (decisionId, selectedOptionIds) => {
    const optionIds = Array.isArray(selectedOptionIds)
      ? selectedOptionIds
      : [selectedOptionIds];
    const response = await API.post(`/api/decisions/${decisionId}/vote`, { optionIds }, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getMyVote: async (decisionId) => {
    const response = await API.get(`/api/decisions/${decisionId}/my-vote`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getResults: async (decisionId) => {
    const response = await API.get(`/api/decisions/${decisionId}/results`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getCategories: async () => {
    const response = await API.get('/api/categories', {
      headers: getAuthHeaders(),
    });
    return response.data;
  }
};

export default decisionService;