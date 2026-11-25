import API from './api';

// All requests inherit the JWT Authorization header from the API interceptor.
const discussionService = {
  getComments: async (decisionId) => {
    const response = await API.get(`/api/decisions/${decisionId}/comments`);
    return response.data;
  },

  addComment: async (decisionId, { content, parentId }) => {
    const payload = { content };
    if (parentId != null) payload.parentId = parentId;
    const response = await API.post(
      `/api/decisions/${decisionId}/comments`,
      payload
    );
    return response.data;
  },

  deleteComment: async (commentId) => {
    await API.delete(`/api/comments/${commentId}`);
  },

  reportContent: async ({ targetType, targetId, reason }) => {
    const response = await API.post('/api/reports', {
      targetType,
      targetId,
      reason,
    });
    return response.data;
  },

  hideComment: async (commentId) => {
    const response = await API.patch(`/api/admin/comments/${commentId}/hide`);
    return response.data;
  },

  flagDecision: async (decisionId) => {
    const response = await API.patch(`/api/admin/decisions/${decisionId}/flag`);
    return response.data;
  },
};

export const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export default discussionService;
