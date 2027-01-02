import { useCallback, useEffect, useMemo, useState } from 'react';
import { NO_SOURCES, type Overrides } from '../../shared/userSources';
import { fetchProvided, ProviderError, type Provided, type ProviderFailure } from './provider';
import type { Outcome } from './renewal';
import { useRenewal } from './useRenewal';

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
  outcome: Outcome;
}

/**
 * The links of a person's own server: asked for once it is known, which is as the site opens,
 * when they ask again, and by itself before the links end (renewal.ts). In memory only, and only
 * for as long as the server said.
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
        if (isCancelled) return;
        const { expiresAt } = given;
        const outcome = { answeredAt: Date.now(), expiresAt, failure: null, failures: 0 };
        setAnswer({ request, given, outcome });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        const failure = error instanceof ProviderError ? error.failure : 'unreachable';
        const answeredAt = Date.now();
        setAnswer((last) => {
          // No answer says nothing of the links it gave before; a refusal takes them back.
          const isSame = last?.request.url === request.url && last.request.token === request.token;
          const given =
            isSame && failure === 'unreachable' && last.given && last.given.expiresAt > answeredAt
              ? last.given
              : null;
          const failures = (isSame ? last.outcome.failures : 0) + 1;
          const expiresAt = given?.expiresAt ?? null;
          return { request, given, outcome: { answeredAt, expiresAt, failure, failures } };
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
  const refresh = useCallback(() => setAttempt((count) => count + 1), []);
  const expire = useCallback(() => setExpired(given), [given]);
  useRenewal(answer?.request === request ? answer.outcome : null, refresh, expire);
  const isExpired = given !== null && given === expired;

  let status: ProviderState['status'] = 'none';
  if (request && answer?.request !== request) status = 'loading';
  else if (request && answer) status = answer.outcome.failure ?? (isExpired ? 'expired' : 'ready');

  const held = isExpired ? null : given;
  const provided: Overrides = held?.overrides ?? NO_SOURCES.overrides;
  const provider = useMemo<ProviderState>(
    () => ({ status, given: held, refresh }),
    [status, held, refresh],
  );
  return { provider, provided };
}
