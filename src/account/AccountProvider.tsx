import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ApiError,
  deleteAccount as requestDeletion,
  endSession,
  fetchAccount,
} from '../api/client';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { readSignedIn, type SignedIn } from './account';
import { AccountContext } from './context';
import { DeleteAccountDialog } from './DeleteAccountDialog';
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
  const [isDeleting, setIsDeleting] = useState(false);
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

  const token = account?.token;
  const currentToken = useRef(token);
  useEffect(() => {
    currentToken.current = token;
  }, [token]);

  // On each visit: whether they are still an admin, and whether the session still holds. An
  // answer that comes after they signed out is about nobody.
  useEffect(() => {
    if (!kept) return;
    let isCancelled = false;
    const isCurrent = () => !isCancelled && currentToken.current === kept.token;
    fetchAccount(kept.token)
      .then((current) => {
        if (isCurrent()) setAccount({ ...kept, ...current });
      })
      .catch((error: unknown) => {
        const isRefused = error instanceof ApiError && error.status === 401;
        if (isRefused && isCurrent()) setAccount(null);
      });
    return () => {
      isCancelled = true;
    };
  }, [kept, setAccount]);

  const signOut = useCallback(() => {
    // This browser forgets the session whether or not the server can be told now.
    if (token) endSession(token).catch(() => undefined);
    setAccount(null);
    setProblem(null);
  }, [token, setAccount]);

  const deleteAccount = async () => {
    if (!token) throw new Error('Nobody is signed in');
    try {
      await requestDeletion(token);
    } catch (error) {
      // The session is over: this browser is signed out, and nothing was deleted by it.
      if (error instanceof ApiError && error.status === 401) setAccount(null);
      throw error;
    }
    setAccount(null);
  };
  const askToDelete = useCallback(() => setIsDeleting(true), []);

  const value = useMemo(
    () => ({
      account: isFinishing ? null : account,
      problem,
      isFinishing,
      signOut,
      askToDelete,
    }),
    [account, problem, isFinishing, signOut, askToDelete],
  );
  return (
    <AccountContext.Provider value={value}>
      {children}
      {/* Here, not in the menu, which goes with the account it deletes. */}
      <DeleteAccountDialog
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        onDelete={deleteAccount}
      />
    </AccountContext.Provider>
  );
}
