import {
  SIGN_IN_CODE_PARAM,
  SIGN_IN_PROBLEM_PARAM,
  SIGN_IN_PROBLEMS,
  type SignInProblem,
} from '../../shared/adminSignIn';

/** What came back from signing in with Google: a code to trade for a session, or a problem. */
export interface SignInReturn {
  code: string | null;
  problem: SignInProblem | null;
}

export const SIGN_IN_PROBLEM_TEXT: Record<SignInProblem, string> = {
  'not-set-up': 'הכניסה עם Google עוד לא הוגדרה בשרת. אפשר להיכנס עם סיסמה.',
  cancelled: 'הכניסה עם Google בוטלה.',
  'not-allowed': 'החשבון הזה לא מוגדר כמנהל. נסו חשבון אחר.',
  failed: 'הכניסה עם Google לא הצליחה. נסו שוב.',
};

/** Reads the admin page's address; null when it does not come back from Google. */
export function readSignInReturn(hash: string): SignInReturn | null {
  const params = new URLSearchParams(hash.split('?')[1] ?? '');
  const code = params.get(SIGN_IN_CODE_PARAM);
  if (code) return { code, problem: null };
  const why = params.get(SIGN_IN_PROBLEM_PARAM);
  if (why === null) return null;
  return { code: null, problem: SIGN_IN_PROBLEMS.find((known) => known === why) ?? 'failed' };
}
