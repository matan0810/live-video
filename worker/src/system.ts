import { isRecord } from '../../shared/isRecord';
import { parseSystemStatus } from '../../shared/system';
import { requireAdmin } from './admins';
import type { Env } from './env';
import { json } from './http';

/** GET /admin/system: the server's version, how full its database is, and what failed. */
export async function readSystem(request: Request, env: Env) {
  await requireAdmin(request, env);
  // D1 tells the size of the database with any answer.
  const { results, meta } = await env.DB.prepare(
    'SELECT COALESCE(SUM(count), 0) AS failures, MAX(day) AS lastFailure FROM failures',
  ).all();
  const [row] = results.filter(isRecord);
  const system = parseSystemStatus({
    ...row,
    version: env.VERSION,
    deployedAt: Number(env.DEPLOYED_AT),
    databaseBytes: isRecord(meta) ? meta.size_after : null,
  });
  if (!system) throw new Error('The failures were not counted');
  return json({ system });
}
