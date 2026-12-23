import { isRecord } from './isRecord.ts';

/** An account as the Worker tells it to the person signed in to it. */
export interface Account {
  /** Names the account to the owner and to nobody else, and opens nothing by itself. */
  code: string;
  /** Decided by the Worker on every request; the site only uses it to offer the admin area. */
  isAdmin: boolean;
}

const ACCOUNT_CODE = /^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/;

/** The first 12 hex digits of the stored id, which is already a keyed hash. */
export function accountCode(userId: string) {
  return `${userId.slice(0, 4)}-${userId.slice(4, 8)}-${userId.slice(8, 12)}`;
}

export function parseAccount(data: unknown): Account | null {
  if (!isRecord(data) || typeof data.code !== 'string' || !ACCOUNT_CODE.test(data.code)) {
    return null;
  }
  return { code: data.code, isAdmin: data.isAdmin === true };
}

/** The name shown for a person: their first name from Google, cleaned and capped. */
export function displayName(raw: unknown) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\p{C}/gu, '').trim().slice(0, 40);
}

/** The secret a browser keeps while signing in, and its SHA-256, which starts the sign-in. */
export const SIGN_IN_SECRET = /^[0-9a-f]{64}$/;

/** A finished sign-in's one-time code: a random part, and the name sealed under it. */
export const SIGN_IN_CODE = /^[\w-]{43}\.[\w-]{22,400}$/;

/**
 * How the Worker sends a viewer back from Google: `#/signed-in/<code>`, or
 * `#/signed-in?error=<why>`. The "#" part of an address is never sent to a server.
 */
export const SIGNED_IN_PATH = '/signed-in';

/** Why signing in did not work: the Worker is not set up, backed out at Google, other. */
export const SIGN_IN_PROBLEMS = ['unavailable', 'cancelled', 'failed'] as const;

export type SignInProblem = (typeof SIGN_IN_PROBLEMS)[number];
