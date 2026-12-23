import type { SignInProblem } from '../../shared/account';
import { sha256 } from '../../shared/hash';
import { isRecord } from '../../shared/isRecord';
import { ADMIN_HASH } from '../adminHash';
import { exchangeSignInCode, googleSignInUrl } from '../api/client';
import { readSignInReturn, type SignedIn } from './account';

/**
 * Kept while at Google: a secret only this browser has, without which the code that comes
 * back opens nothing, and where to return to (the admin area keeps the links it was opened with).
 */
const STORAGE_KEY = 'live-video:sign-in';

/** Off to Google. The address carries only the hash of the secret. */
export async function goToGoogle() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const secret = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ secret, place: window.location.hash }));
  } catch {
    // Without storage the way back finds no secret, and says that signing in did not work.
  }
  window.location.assign(googleSignInUrl(await sha256(secret)));
}

function takeKept() {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    localStorage.removeItem(STORAGE_KEY);
    if (!isRecord(kept) || typeof kept.secret !== 'string') return null;
    const place = typeof kept.place === 'string' ? kept.place : '';
    return { secret: kept.secret, place: place.startsWith(ADMIN_HASH) ? place : '' };
  } catch {
    return null;
  }
}

/** How the page opened: on the way back from Google, with a session coming or a problem. */
export interface FinishedSignIn {
  session: Promise<SignedIn> | null;
  problem: SignInProblem | null;
}

/**
 * On loading, before anything reads the address: takes what came back from Google off it, so
 * neither a reload nor a shared link carries it, puts back where the viewer was, and trades
 * the code. Done here and not in a component, because a code works only once.
 */
export function finishSignIn(): FinishedSignIn {
  const returned = readSignInReturn(window.location.hash);
  if (!returned) return { session: null, problem: null };
  const kept = takeKept();
  const { pathname, search } = window.location;
  window.history.replaceState(null, '', pathname + search + (kept?.place ?? ''));
  if ('problem' in returned) return { session: null, problem: returned.problem };
  if (!kept) return { session: null, problem: 'failed' };
  return { session: exchangeSignInCode(returned.code, kept.secret), problem: null };
}
