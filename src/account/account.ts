import {
  parseAccount,
  SIGN_IN_CODE_PARAM,
  SIGN_IN_PROBLEM_PARAM,
  SIGN_IN_PROBLEMS,
  type Account,
  type SignInProblem,
} from '../../shared/account';
import { isRecord } from '../../shared/isRecord';

/** Someone signed in on this browser, with the token that says so to the Worker. */
export interface SignedIn extends Account {
  token: string;
}

/**
 * What is kept in the browser, if it is whole and its token ("<expiry in ms>.…") has not
 * expired. Only decides what to show: the Worker checks the token on every request.
 */
export function readSignedIn(stored: unknown, now = Date.now()): SignedIn | null {
  const account = parseAccount(stored);
  if (!account || !isRecord(stored) || typeof stored.token !== 'string') return null;
  const expiry = /^(\d+)\../.exec(stored.token)?.[1];
  if (expiry === undefined || Number(expiry) <= now) return null;
  return { ...account, token: stored.token };
}

/** What came back from signing in with Google: a code to trade for a session, or a problem. */
export interface SignInReturn {
  code: string | null;
  problem: SignInProblem | null;
}

/** Reads the page's address; null when it does not come back from Google. */
export function readSignInReturn(hash: string): SignInReturn | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const code = params.get(SIGN_IN_CODE_PARAM);
  if (code) return { code, problem: null };
  const why = params.get(SIGN_IN_PROBLEM_PARAM);
  if (why === null) return null;
  return { code: null, problem: SIGN_IN_PROBLEMS.find((known) => known === why) ?? 'failed' };
}
