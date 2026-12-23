import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ApiError,
  deleteAccount as requestDeletion,
  endSession,
  fetchAccount,
} from '../api/client';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { readSignedIn, type SignedIn } from './account';
import { AccountContext } from './context';
import type { FinishedSignIn } from './signIn';

const STORAGE_KEY = 'live-video:account';

interface AccountProviderProps {
  /** What this page load brought back from Google, if anything. */
  finished: FinishedSignIn;
  children: ReactNode;
}

/** Who is signed in on this browser, for the whole site. */
export function AccountProvider({ finished, children }: AccountProviderProps) {
  const { session } = finished;
  const [account, setAccount] = useLocalStorage<SignedIn | null>(STORAGE_KEY, null, readSignedIn);
  const [problem, setProblem] = useState(finished.problem);
  const [isFinishing, setIsFinishing] = useState(session !== null);
  // The account this page opened with; one that signs in later is fresh from the Worker.
  const [kept] = useState(session === null ? account : null);

  useEffect(() => {
    if (!session) return;
    let isCancelled = false;
    session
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
  }, [session, setAccount]);

  // On each visit: whether they are still an admin, and whether the session still holds.
  useEffect(() => {
    if (!kept) return;
    let isCancelled = false;
    fetchAccount(kept.token)
      .then((current) => {
        if (!isCancelled) setAccount({ ...kept, ...current });
      })
      .catch((error: unknown) => {
        const isRefused = error instanceof ApiError && error.status === 401;
        if (!isCancelled && isRefused) setAccount(null);
      });
    return () => {
      isCancelled = true;
    };
  }, [kept, setAccount]);

  const token = account?.token;
  const signOut = useCallback(() => {
    // This browser forgets the session whether or not the server can be told now.
    if (token) endSession(token).catch(() => undefined);
    setAccount(null);
    setProblem(null);
  }, [token, setAccount]);

  const deleteAccount = useCallback(async () => {
    if (token) await requestDeletion(token);
    setAccount(null);
  }, [token, setAccount]);

  const value = useMemo(
    () => ({
      account: isFinishing ? null : account,
      problem,
      isFinishing,
      signOut,
      deleteAccount,
    }),
    [account, problem, isFinishing, signOut, deleteAccount],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
