const normalizeRole = (role) => {
  if (!role) return 'ROLE_USER';
  const upper = String(role).trim().toUpperCase();
  return upper.startsWith('ROLE_') ? upper : `ROLE_${upper}`;
};

export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}') || {};
  } catch {
    return {};
  }
};

export const getCurrentUserId = () => getCurrentUser().id ?? null;

export const isModerator = () => {
  const role = normalizeRole(getCurrentUser().role);
  return role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR';
};

export const isAdmin = () => normalizeRole(getCurrentUser().role) === 'ROLE_ADMIN';
