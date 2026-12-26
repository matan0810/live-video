import { parseLogEntry } from '../../shared/adminLog';
import { DAY_MS, LOG } from '../../shared/limits';
import { requireAdmin } from './admins';
import type { Change } from './channelChanges';
import type { Env } from './env';
import { countFailure } from './failures';
import { json } from './http';
import type { Sql, Statement } from './sql';

/** Drops the lines that have had their time; also on the Worker's schedule (cleanup.ts). */
export const forgetOldLines = (sql: Sql, now: number): Statement =>
  sql.prepare('DELETE FROM admin_log WHERE at < ?1').bind(now - LOG.days * DAY_MS);

/**
 * Records what an admin did, and not who. It is written after the deed: a line that cannot be
 * written must not tell the admin that a save which stands has failed.
 */
export async function logChanges(env: Env, changes: readonly Change[], now = Date.now()) {
  if (changes.length === 0) return;
  const sql = env.DB;
  try {
    await sql.batch([
      ...changes.map(({ action, subject }) =>
        sql
          .prepare('INSERT INTO admin_log (at, action, subject) VALUES (?1, ?2, ?3)')
          .bind(now, action, subject),
      ),
      forgetOldLines(sql, now),
      sql
        .prepare(
          'DELETE FROM admin_log WHERE id NOT IN (SELECT id FROM admin_log ORDER BY id DESC LIMIT ?1)',
        )
        .bind(LOG.lines),
    ]);
  } catch (error) {
    console.error('The admin log was not written', error);
    await countFailure(env);
  }
}

/** GET /admin/log: what was done, newest first. */
export async function readLog(request: Request, env: Env) {
  await requireAdmin(request, env);
  const { results } = await env.DB.prepare(
    'SELECT at, action, subject FROM admin_log ORDER BY id DESC LIMIT ?1',
  )
    .bind(LOG.shown)
    .all();
  return json({ log: results.map(parseLogEntry).filter((entry) => entry !== null) }, 200, {
    'Cache-Control': 'no-store',
  });
}
