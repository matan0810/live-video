import { isRecord } from './isRecord.ts';

/** Who is signed in, as the Worker tells the site. */
export interface Account {
  email: string;
  /** Decided by the Worker on every request; the site only uses it to offer the admin area. */
  isAdmin: boolean;
}

export function parseAccount(data: unknown): Account | null {
  if (!isRecord(data) || typeof data.email !== 'string' || !data.email) return null;
  return { email: data.email, isAdmin: data.isAdmin === true };
}

/**
 * How the Worker sends a viewer back from Google to the site: in the address's "#" part,
 * which browsers never send to a server, as `#signin=<code>` or `#signin-problem=<why>`.
 */
export const SIGN_IN_CODE_PARAM = 'signin';
export const SIGN_IN_PROBLEM_PARAM = 'signin-problem';

/** Why signing in did not work: no Google client on the Worker, backed out at Google, other. */
export const SIGN_IN_PROBLEMS = ['not-set-up', 'cancelled', 'failed'] as const;

export type SignInProblem = (typeof SIGN_IN_PROBLEMS)[number];
