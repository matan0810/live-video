import { useCallback, useEffect, useState } from 'react';
import type { UserSources } from '../../shared/userSources';
import { fetchSources, saveSources } from '../api/client';

interface Read {
  /** Whose session it was read with: another's is never shown. */
  token: string;
  sources: UserSources | null;
}

/** What the signed-in person set for themselves. In memory only: the account keeps it. */
export function useSavedSources(token: string | null) {
  const [read, setRead] = useState<Read | null>(null);
  const [attempt, setAttempt] = useState(0);
  const current = read?.token === token ? read : null;

  useEffect(() => {
    if (!token) return;
    let isCancelled = false;
    const show = (sources: UserSources | null) => {
      if (!isCancelled) setRead({ token, sources });
    };
    fetchSources(token).then(show, () => show(null));
    return () => {
      isCancelled = true;
    };
  }, [token, attempt]);

  const reload = useCallback(() => {
    setRead(null);
    setAttempt((count) => count + 1);
  }, []);

  /** Changes what the server has now, which another device may have changed meanwhile. */
  const change = useCallback(
    async (update: (sources: UserSources) => UserSources) => {
      if (!token) throw new Error('Nobody is signed in');
      const sources = await saveSources(token, update(await fetchSources(token)));
      setRead({ token, sources });
    },
    [token],
  );

  return {
    saved: current?.sources ?? null,
    hasFailed: current !== null && current.sources === null,
    reload,
    change,
  };
}
