import type { Env } from './env';
import { json } from './http';
import { first } from './sql';

/** A day by the server's clock, e.g. "2026-12-26". */
export const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * Counts a request that failed through the server's own fault: how many in a day, and nothing
 * of what was asked or by whom. The daily warning reads it (scripts/warn.ts). A count that
 * cannot be written must not make the failure worse.
 */
export async function countFailure(env: Env, now = Date.now()) {
  try {
    await env.DB.prepare(
      'INSERT INTO failures (day, count) VALUES (?1, 1) ON CONFLICT (day) DO UPDATE SET count = count + 1',
    )
      .bind(dayOf(now))
      .run();
  } catch (error) {
    console.error('The failure was not counted', error);
  }
}

/** GET /health: the Worker answers, its database has its tables, and there is a channel list. */
export async function health(env: Env, listKey: string) {
  await first(env.DB.prepare('SELECT COUNT(*) AS n FROM failures'));
  if ((await env.KV.get(listKey)) === null) throw new Error('There is no channel list');
  return json({ ok: true }, 200, { 'Cache-Control': 'no-store' });
}
