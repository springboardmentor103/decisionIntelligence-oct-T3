import API from './api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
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
      deadline: decisionData.deadline,
      options: (decisionData.options || []).map((option) => ({
        optionText: option.optionText || option.text,
      })),
    };

    const response = await API.post('/decisions', payload, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  addOption: async (decisionId, optionText) => {
    const payload = {
      optionText: optionText,
      decisionId: decisionId
    };

    const response = await API.post('/options', payload, {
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
    const response = await API.get('/decisions', {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getDecisionById: async (id) => {
    const response = await API.get(`/decisions/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  updateDecision: async (id, decisionData) => {
    const response = await API.put(`/decisions/${id}`, decisionData, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  deleteDecision: async (id) => {
    const response = await API.delete(`/decisions/${id}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getOptionsByDecision: async (decisionId) => {
    const response = await API.get(`/options/decision/${decisionId}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  castVote: async (decisionId, optionId) => {
    const response = await API.post(`/decisions/${decisionId}/vote`, { optionId }, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getResults: async (decisionId) => {
    const response = await API.get(`/decisions/${decisionId}/results`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  },

  getCategories: async () => {
    const response = await API.get('/categories', {
      headers: getAuthHeaders(),
    });
    return response.data;
  }
};

export default decisionService;