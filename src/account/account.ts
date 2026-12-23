import {
  displayName,
  parseAccount,
  SIGN_IN_PROBLEMS,
  SIGNED_IN_PATH,
  type Account,
  type SignInProblem,
} from '../../shared/account';
import { isRecord } from '../../shared/isRecord';

/** The account signed in on this browser: the session's token and the first name it shows. */
export interface SignedIn extends Account {
  token: string;
  name: string;
}

const TOKEN = /^[\w-]{20,100}$/;

/**
 * What the Worker answers a finished sign-in with, and what is kept in the browser. Only
 * decides what to show: the Worker checks the token on every request.
 */
export function readSignedIn(data: unknown): SignedIn | null {
  const account = parseAccount(data);
  if (!account || !isRecord(data) || typeof data.token !== 'string') return null;
  if (!TOKEN.test(data.token)) return null;
  return { ...account, token: data.token, name: displayName(data.name) };
}

/** What came back from signing in with Google: a code to trade for a session, or a problem. */
export type SignInReturn = { code: string } | { problem: SignInProblem };

/** Reads the page's address; null when it does not come back from Google. */
export function readSignInReturn(hash: string): SignInReturn | null {
  const [path = '', query] = hash.replace(/^#/, '').split('?');
  if (path === SIGNED_IN_PATH) {
    const why = new URLSearchParams(query).get('error');
    return { problem: SIGN_IN_PROBLEMS.find((known) => known === why) ?? 'failed' };
  }
  const code = path.startsWith(`${SIGNED_IN_PATH}/`) ? path.slice(SIGNED_IN_PATH.length + 1) : '';
  return code ? { code } : null;
}
