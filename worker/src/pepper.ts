import { hmac } from '../../shared/hash';
import type { Env } from './env';
import { HttpError } from './http';

/** Shorter than this, the secret is not the one the deploy made: refuse rather than hash weakly. */
const MIN_PEPPER = 32;

/** Whether the Worker has its key, so it may store a hash of anything about a person. */
export const hasPepper = (env: Env): boolean => (env.ACCOUNT_PEPPER ?? '').length >= MIN_PEPPER;

/**
 * The keyed hash every stored id, token and address goes through. Without the key it
 * refuses: a bare SHA-256 of an address or of Google's id could be reversed by trying them.
 */
export async function keyed(env: Env, text: string): Promise<string> {
  const pepper = env.ACCOUNT_PEPPER;
  if (!pepper || pepper.length < MIN_PEPPER) throw new HttpError(503, 'Not configured');
  return hmac(pepper, text);
}
