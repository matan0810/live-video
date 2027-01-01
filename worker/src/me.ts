import type { Env } from './env';
import { describeAccount } from './admins';
import { json, noContent } from './http';
import { requireUser } from './session';
import type { Sql, Statement, Value } from './sql';

/** GET /me: the account's code, and whether it is an admin now. */
export async function readMe(request: Request, env: Env) {
  return json(describeAccount(env, await requireUser(request, env)));
}

/** DELETE /me: the account and everything it has, on every device. */
export async function deleteMe(request: Request, env: Env) {
  const user = await requireUser(request, env);
  await env.DB.batch(forgetUsers(env.DB, 'id = ?1', user));
  return noContent();
}

/**
 * The statements that delete the users a condition on `users` picks, and all they own. A new
 * table with something of a person's gets a line here, before the users themselves; a test
 * fails for a table that refers to `users` and is not here.
 */
export function forgetUsers(sql: Sql, where: string, ...values: Value[]): Statement[] {
  const picked = `SELECT id FROM users WHERE ${where}`;
  return [
    sql.prepare(`DELETE FROM sign_in_codes WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM user_sources WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM sessions WHERE user IN (${picked})`).bind(...values),
    sql.prepare(`DELETE FROM users WHERE ${where}`).bind(...values),
  ];
}
