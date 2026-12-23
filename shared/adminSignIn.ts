/**
 * How the Worker sends the admin back from Google to the site: in the address's "#" part,
 * which browsers never send to a server, as `#/admin?signin=<code>` or `#/admin?problem=<why>`.
 */
export const SIGN_IN_CODE_PARAM = 'signin';
export const SIGN_IN_PROBLEM_PARAM = 'problem';

/** Why signing in with Google did not work. */
export const SIGN_IN_PROBLEMS = [
  /** The Worker has no Google client, or no list of admins. */
  'not-set-up',
  /** The admin backed out at Google. */
  'cancelled',
  /** Signed in to Google, but not as one of the admins. */
  'not-allowed',
  'failed',
] as const;

export type SignInProblem = (typeof SIGN_IN_PROBLEMS)[number];
