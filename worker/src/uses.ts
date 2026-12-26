import { isRecord } from '../../shared/isRecord';
import { BODY_BYTES, DAY_MS, USE } from '../../shared/limits';
import { dayOfUse, isUse, parseUseSums, USES } from '../../shared/usage';
import { requireAdmin } from './admins';
import type { Env } from './env';
import { HttpError, json, noContent, onlyFields, readJson } from './http';
import { enforceBurstLimit } from './rateLimit';

/**
 * POST /uses: something a device did today for the first time, added to the day's sum. It
 * comes with no session and nothing about the device. Past the day's limit it is let go in
 * silence, so a flood can neither write without end nor trouble a viewer.
 */
export async function countUse(request: Request, env: Env, now = Date.now()) {
  await enforceBurstLimit(request, env, env.USE_LIMITER, 'use');
  const { use } = onlyFields(await readJson(request, BODY_BYTES.use), ['use']);
  if (!isUse(use)) throw new HttpError(400, 'Not a use');
  await env.DB.prepare(
    `INSERT INTO uses (day, use, devices)
       SELECT ?1, ?2, 1 WHERE (SELECT COALESCE(SUM(devices), 0) FROM uses WHERE day = ?1) < ?3
       ON CONFLICT (day, use) DO UPDATE SET devices = devices + 1`,
  )
    .bind(dayOfUse(now), use, USE.perDay)
    .run();
  return noContent();
}

/** GET /admin/uses: the sums of the last week and month, today in both. */
export async function readUses(request: Request, env: Env, now = Date.now()) {
  await requireAdmin(request, env);
  const since = (days: number) => dayOfUse(now - (days - 1) * DAY_MS);
  const { results } = await env.DB.prepare(
    `SELECT use, SUM(CASE WHEN day >= ?1 THEN devices ELSE 0 END) AS week, SUM(devices) AS month
       FROM uses WHERE day >= ?2 GROUP BY use`,
  )
    .bind(since(USE.weekDays), since(USE.monthDays))
    .all();
  const found = results.filter(isRecord);
  return json({
    uses: USES.map(
      (use) => parseUseSums(found.find((row) => row.use === use)) ?? { use, week: 0, month: 0 },
    ),
  });
}
