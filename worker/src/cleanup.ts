import { SIGN_IN_MS } from './googleSignIn';
import { forgetUsers } from './me';
import { CODE_MS } from './session';
import type { Sql } from './sql';

/** An account nobody used for this long (24 months) is deleted, with all it holds. */
export const IDLE_ACCOUNT_MS = 730 * 24 * 60 * 60 * 1000;

/**
 * Deletes what has had its time, on the Worker's schedule (wrangler.jsonc), so nothing about a
 * person waits for a request. Reports in KV delete themselves (reports.ts).
 */
export async function cleanUp(sql: Sql, now = Date.now()) {
  await sql.batch([
    sql.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    sql.prepare('DELETE FROM sign_ins WHERE created_at < ?1').bind(now - SIGN_IN_MS),
    sql.prepare('DELETE FROM sign_in_codes WHERE created_at < ?1').bind(now - CODE_MS),
    ...forgetUsers(sql, 'last_seen_at < ?1', now - IDLE_ACCOUNT_MS),
  ]);
}
