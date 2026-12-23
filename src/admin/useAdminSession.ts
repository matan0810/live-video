import { useCallback, useEffect, useState } from 'react';
import type { SignInProblem } from '../../shared/adminSignIn';
import { exchangeSignInCode, login } from '../api/client';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { ADMIN_TOKEN_KEY, liveAdminToken } from '../adminSession';
import type { SignInReturn } from './signInReturn';

/**
 * The admin's session token, kept in this browser until it expires or they sign out. Coming
 * back from Google (`returned`), its code is traded for one first.
 */
export function useAdminSession(returned: SignInReturn | null) {
  const [token, setToken] = useLocalStorage<string | null>(ADMIN_TOKEN_KEY, null, (stored) =>
    liveAdminToken(stored),
  );
  const [problem, setProblem] = useState<SignInProblem | null>(returned?.problem ?? null);
  const code = returned?.code ?? null;
  const [isFinishing, setIsFinishing] = useState(code !== null);

  useEffect(() => {
    if (code === null) return;
    let isCancelled = false;
    exchangeSignInCode(code)
      .then((session) => {
        if (!isCancelled) setToken(session);
      })
      .catch(() => {
        if (!isCancelled) setProblem('failed');
      })
      .finally(() => {
        if (!isCancelled) setIsFinishing(false);
      });
    return () => {
      isCancelled = true;
    };
  }, [code, setToken]);

  const signIn = useCallback(
    async (password: string) => setToken(await login(password)),
    [setToken],
  );
  const signOut = useCallback(() => setToken(null), [setToken]);

  return { token, problem, isFinishing, signIn, signOut };
}
