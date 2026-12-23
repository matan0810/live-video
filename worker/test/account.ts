import { accountCode } from '../../shared/account';
import type { Env } from '../src/env';
import { keyed } from '../src/pepper';

/** A signed-in account made straight in the database, as a finished sign-in leaves it. */
export async function signedIn(env: Env, googleId: string) {
  const user = await keyed(env, `google:${googleId}`);
  const token = `token-${googleId}-0123456789abcdef`;
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO users VALUES (?1, ?2, ?2)').bind(user, now),
    env.DB.prepare('INSERT OR IGNORE INTO sessions VALUES (?1, ?2, ?3, ?4)').bind(
      await keyed(env, token),
      user,
      now,
      now + 60_000,
    ),
  ]);
  return { token, code: accountCode(user) };
}
