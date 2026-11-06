import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

// Helper to attach JWT Bearer token if available
const getAuthHeaders = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('jwt');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const decisionService = {
  // 1. Create a new decision
  createDecision: async (decisionData) => {
    const payload = {
      title: decisionData.title,
      description: decisionData.description,
      creatorId: decisionData.creatorId || 1, // fallback user ID if not logged in
      communityId: decisionData.communityId || null,
      categoryId: decisionData.categoryId || 1,
      visibility: decisionData.visibility || 'PUBLIC',
      deadline: decisionData.deadline // Format: "YYYY-MM-DDTHH:mm:ss"
    };

    const response = await axios.post(`${API_BASE_URL}/decisions`, payload, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      }
    });
    return response.data;
  },

  // 2. Add options to a created decision (Two-step flow as per Mohan's backend)
  addOption: async (decisionId, optionText) => {
    const payload = {
      optionText: optionText,
      decisionId: decisionId
    };

    const response = await axios.post(`${API_BASE_URL}/options`, payload, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      }
    });
    return response.data;
  },

  // 3. Batch helper: Create Decision + Add all options sequentially
  createDecisionWithOptions: async (decisionData, optionsList) => {
    // Step A: Create Decision
    const createdDecision = await decisionService.createDecision(decisionData);
    const decisionId = createdDecision.id || createdDecision.decisionId;

    // Step B: Loop and post options
    const createdOptions = [];
    for (const text of optionsList) {
      if (text && text.trim()) {
        const opt = await decisionService.addOption(decisionId, text.trim());
        createdOptions.push(opt);
      }
    }

    return {
      decision: createdDecision,
      options: createdOptions
    };
  },

  // 4. Get a single decision by ID
  getDecisionById: async (id) => {
    const response = await axios.get(`${API_BASE_URL}/decisions/${id}`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // 5. Get options for a specific decision
  getOptionsByDecision: async (decisionId) => {
    const response = await axios.get(`${API_BASE_URL}/options/decision/${decisionId}`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // 6. Cast Vote (Requires JWT Bearer Token)
  castVote: async (decisionId, optionId) => {
    const response = await axios.post(
      `${API_BASE_URL}/decisions/${decisionId}/vote`,
      { optionId: optionId },
      {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        }
      }
    );
    return response.data;
  },

  // 7. Get Voting Results
  getResults: async (decisionId) => {
    const response = await axios.get(`${API_BASE_URL}/decisions/${decisionId}/results`, {
      headers: getAuthHeaders()
    });
    return response.data;
  },

  // 8. Fetch predefined categories
  getCategories: async () => {
    const response = await axios.get(`${API_BASE_URL}/categories`);
    return response.data;
  }
};

export default decisionService;