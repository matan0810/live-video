import { accountCode, type Account } from '../../shared/account';
import type { Env } from './env';
import { HttpError } from './http';
import { requireUser } from './session';

/** What the site is told of an account. Admins are those whose code is in `ADMIN_USERS`. */
export function describeAccount(env: Env, user: string): Account {
  const code = accountCode(user);
  const admins = (env.ADMIN_USERS ?? '').split(',').map((entry) => entry.trim().toLowerCase());
  return { code, isAdmin: admins.includes(code) };
}

/** Every admin endpoint calls this first: 401 without a session, 403 for anyone else. */
export async function requireAdmin(request: Request, env: Env) {
  const user = await requireUser(request, env);
  if (!describeAccount(env, user).isAdmin) throw new HttpError(403, 'Not an admin');
}
