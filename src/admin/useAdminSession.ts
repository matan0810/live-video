import { useCallback } from 'react';
import { login } from '../api/client';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { ADMIN_TOKEN_KEY, liveAdminToken } from '../adminSession';

/** The admin's session token, kept in this browser until it expires or they sign out. */
export function useAdminSession() {
  const [token, setToken] = useLocalStorage<string | null>(ADMIN_TOKEN_KEY, null, (stored) =>
    liveAdminToken(stored),
  );

  const signIn = useCallback(
    async (password: string) => setToken(await login(password)),
    [setToken],
  );
  const signOut = useCallback(() => setToken(null), [setToken]);

  return { token, signIn, signOut };
}
