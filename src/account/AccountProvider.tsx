import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SignInProblem } from '../../shared/account';
import { ApiError, exchangeSignInCode, fetchAccount } from '../api/client';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { readSignedIn, type SignedIn, type SignInReturn } from './account';
import { AccountContext } from './context';

const STORAGE_KEY = 'live-video:account';

interface AccountProviderProps {
  /** What came back from Google with this page load, if anything. */
  returned: SignInReturn | null;
  children: ReactNode;
}

/** Who is signed in on this browser, for the whole site. */
export function AccountProvider({ returned, children }: AccountProviderProps) {
  const [account, setAccount] = useLocalStorage<SignedIn | null>(STORAGE_KEY, null, (stored) =>
    readSignedIn(stored),
  );
  const [problem, setProblem] = useState<SignInProblem | null>(returned?.problem ?? null);
  const code = returned?.code ?? null;
  const [isFinishing, setIsFinishing] = useState(code !== null);
  // The session this page opened with; one that starts later is fresh from the Worker.
  const [keptToken] = useState(code === null ? (account?.token ?? null) : null);

  useEffect(() => {
    if (code === null) return;
    let isCancelled = false;
    exchangeSignInCode(code)
      .then((signedIn) => {
        if (!isCancelled) setAccount(signedIn);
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
  }, [code, setAccount]);

  // On each visit: whether they are still an admin, and whether the session still holds.
  useEffect(() => {
    if (keptToken === null) return;
    let isCancelled = false;
    fetchAccount(keptToken)
      .then((current) => {
        if (!isCancelled) setAccount({ ...current, token: keptToken });
      })
      .catch((error: unknown) => {
        const isRefused = error instanceof ApiError && error.status === 401;
        if (!isCancelled && isRefused) setAccount(null);
      });
    return () => {
      isCancelled = true;
    };
  }, [keptToken, setAccount]);

  const signOut = useCallback(() => {
    setAccount(null);
    setProblem(null);
  }, [setAccount]);

  const value = useMemo(
    () => ({ account: isFinishing ? null : account, problem, isFinishing, signOut }),
    [account, problem, isFinishing, signOut],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
