import { ADMIN_TOKEN_KEY, liveAdminToken } from '../adminSession';
import { useLocalStorage } from './useLocalStorage';

/** Whether this browser is signed in to the admin area. */
export function useIsAdmin(): boolean {
  const [token] = useLocalStorage<string | null>(ADMIN_TOKEN_KEY, null, (stored) =>
    liveAdminToken(stored),
  );
  return token !== null;
}
