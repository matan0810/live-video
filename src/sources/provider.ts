import { isRecord } from '../../shared/isRecord';
import { parseOverrides, type Overrides } from '../../shared/userSources';

/** A server that has not answered by then is given up. */
const TIMEOUT_MS = 10_000;
/** More than any real answer: a page of something else is not read as one. */
const MAX_CHARS = 1_000_000;

/** What a person's server gave: links by channel, for as long as it says they hold. */
export interface Provided {
  overrides: Overrides;
  expiresAt: number;
}

/** No answer the browser may read; a key that was not accepted; an answer that is not one. */
export type ProviderFailure = 'unreachable' | 'refused' | 'malformed';

export class ProviderError extends Error {
  constructor(readonly failure: ProviderFailure) {
    super(failure);
  }
}

export function parseProvided(data: unknown, now: number): Provided | null {
  if (!isRecord(data) || typeof data.expiresAt !== 'string') return null;
  if (Object.keys(data).some((name) => !['expiresAt', 'overrides'].includes(name))) return null;
  const overrides = parseOverrides(data.overrides);
  // An ISO time with its zone: without one, each browser would read it by its own clock.
  if (!/^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)$/.test(data.expiresAt)) return null;
  const expiresAt = Date.parse(data.expiresAt);
  return overrides && expiresAt > now ? { overrides, expiresAt } : null;
}

async function ask(url: string, token: string | null): Promise<Response> {
  try {
    return await fetch(`${url}/overrides`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      // The key is for that server alone: not for where it may send the browser on to.
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ProviderError('unreachable');
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    const text = await response.text();
    return text.length <= MAX_CHARS ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Asks a person's own server for its links, straight from the browser; see README.md. */
export async function fetchProvided(url: string, token: string | null): Promise<Provided> {
  const response = await ask(url, token);
  if (response.status === 401 || response.status === 403) throw new ProviderError('refused');
  if (!response.ok) throw new ProviderError('unreachable');
  const provided = parseProvided(await readJson(response), Date.now());
  if (!provided) throw new ProviderError('malformed');
  return provided;
}
