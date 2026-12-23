/** The admin area's address, after the site's own. */
export const ADMIN_HASH = '#/admin';

/** The admin's session, kept by the admin area; the site only looks whether there is one. */
export const ADMIN_TOKEN_KEY = 'live-video:admin-token';

/**
 * A stored session token that has not expired ("<expiry in ms>.<signature>"), or null. Only
 * decides what to show: the Worker checks the signature on every request.
 */
export function liveAdminToken(stored: unknown, now = Date.now()): string | null {
  if (typeof stored !== 'string') return null;
  const expiry = /^(\d+)\../.exec(stored)?.[1];
  return expiry !== undefined && Number(expiry) > now ? stored : null;
}
