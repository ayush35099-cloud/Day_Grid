export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

export function resolveRouteAccess({
  loading,
  hasProfiles,
  isAuthenticated,
  isLocked,
}) {
  if (loading) return 'loading';
  if (!hasProfiles) return 'redirect-register';
  if (!isAuthenticated || isLocked) return 'redirect-login';
  return 'allow';
}
