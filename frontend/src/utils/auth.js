import { getStoredUser } from './storage';

export const normalizeRole = (role) => {
  if (!role) return 'ROLE_USER';
  const upper = String(role).trim().toUpperCase();
  return upper.startsWith('ROLE_') ? upper : `ROLE_${upper}`;
};

/**
 * Read the signed-in user defensively. Malformed or missing localStorage
 * values resolve to an empty object instead of throwing during render.
 */
export const getCurrentUser = () => getStoredUser();

export const getCurrentUserId = () => {
  const { id } = getCurrentUser();
  return id ?? null;
};

export const getCurrentUserRole = () => normalizeRole(getCurrentUser().role);

export const isModerator = () => {
  const role = getCurrentUserRole();
  return role === 'ROLE_ADMIN' || role === 'ROLE_MODERATOR';
};

export const isAdmin = () => getCurrentUserRole() === 'ROLE_ADMIN';

/**
 * True when the signed-in user owns the supplied record. Used only to hide or
 * show UI controls; the backend remains the authorization authority.
 */
export const isOwner = (ownerId) => {
  const currentUserId = getCurrentUserId();
  return (
    currentUserId != null &&
    ownerId != null &&
    Number(currentUserId) === Number(ownerId)
  );
};
