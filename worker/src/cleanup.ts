import {
  CODE_MS,
  DAY_MS,
  FAILURE_DAYS,
  IDLE_ACCOUNT_MS,
  SIGN_IN_MS,
  USE,
} from '../../shared/limits';
import { forgetOldLines } from './adminLog';
import { adminCodes } from './admins';
import type { Env } from './env';
import { dayOf } from './failures';
import { forgetUsers } from './me';

/**
 * Deletes what has had its time, on the Worker's schedule (wrangler.jsonc), so nothing about a
 * person waits for a request. Reports in KV delete themselves (reports.ts). An idle account
 * goes with all it holds, unless it is an admin's: the site must not lose its admin.
 */
export async function cleanUp(env: Env, now = Date.now()) {
  const sql = env.DB;
  const admins = adminCodes(env).map((code) => code.replaceAll('-', ''));
  await sql.batch([
    sql.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    sql.prepare('DELETE FROM sign_ins WHERE created_at < ?1').bind(now - SIGN_IN_MS),
    sql.prepare('DELETE FROM sign_in_codes WHERE created_at < ?1').bind(now - CODE_MS),
    sql.prepare('DELETE FROM failures WHERE day < ?1').bind(dayOf(now - FAILURE_DAYS * DAY_MS)),
    sql.prepare('DELETE FROM reports_sent WHERE day < ?1').bind(dayOf(now)),
    sql.prepare('DELETE FROM uses WHERE day < ?1').bind(dayOf(now - USE.keepDays * DAY_MS)),
    sql.prepare('DELETE FROM site_message WHERE until < ?1').bind(now),
    forgetOldLines(sql, now),
    ...forgetUsers(
      sql,
      'last_seen_at < ?1 AND substr(id, 1, 12) NOT IN (SELECT value FROM json_each(?2))',
      now - IDLE_ACCOUNT_MS,
      JSON.stringify(admins),
    ),
  ]);
}
