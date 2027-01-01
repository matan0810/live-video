import { useCallback, useEffect, useMemo, useState } from 'react';
import { NO_SOURCES, type Overrides } from '../../shared/userSources';
import { fetchProvided, ProviderError, type Provided, type ProviderFailure } from './provider';

export interface ProviderState {
  status: 'none' | 'loading' | 'ready' | 'expired' | ProviderFailure;
  /** What it gave, while it holds. */
  given: Provided | null;
  refresh: () => void;
}

interface Request {
  url: string;
  token: string | null;
  attempt: number;
}
interface Answer {
  request: Request;
  given: Provided | null;
  failure: ProviderFailure | null;
}

/** The longest wait a browser's timer can hold. */
const LONGEST_TIMER_MS = 2 ** 31 - 1;

/**
 * The links of a person's own server: asked for once it is known, which is as the site opens,
 * and when they ask again. In memory only, and only for as long as the server said.
 */
export function useProvider(url: string | null, token: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const request = useMemo(() => (url ? { url, token, attempt } : null), [url, token, attempt]);

  useEffect(() => {
    if (!request) return;
    let isCancelled = false;
    fetchProvided(request.url, request.token)
      .then((given) => {
        if (!isCancelled) setAnswer({ request, given, failure: null });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        const failure = error instanceof ProviderError ? error.failure : 'unreachable';
        setAnswer((last) => {
          // No answer says nothing of the links it gave before; a refusal takes them back.
          const isSame = last?.request.url === request.url && last.request.token === request.token;
          const given = isSame && failure === 'unreachable' ? last.given : null;
          return { request, given, failure };
        });
      });
    return () => {
      isCancelled = true;
    };
  }, [request]);

  // While the same server is asked again, what it gave goes on.
  const isOfThisServer =
    answer !== null && answer.request.url === url && answer.request.token === token;
  const given = isOfThisServer ? answer.given : null;
  const [expired, setExpired] = useState<Provided | null>(null);
  useEffect(() => {
    if (!given) return;
    const left = Math.max(0, given.expiresAt - Date.now());
    const timer = setTimeout(() => setExpired(given), Math.min(left, LONGEST_TIMER_MS));
    return () => clearTimeout(timer);
  }, [given]);
  const isExpired = given !== null && given === expired;

  let status: ProviderState['status'] = 'none';
  if (request && answer?.request !== request) status = 'loading';
  else if (request && answer) status = answer.failure ?? (isExpired ? 'expired' : 'ready');

  const refresh = useCallback(() => setAttempt((count) => count + 1), []);
  const held = isExpired ? null : given;
  const provided: Overrides = held?.overrides ?? NO_SOURCES.overrides;
  const provider = useMemo<ProviderState>(
    () => ({ status, given: held, refresh }),
    [status, held, refresh],
  );
  return { provider, provided };
}
