import { SIGN_IN_CODE, SIGN_IN_SECRET } from '../../shared/account';
import { sha256 } from '../../shared/hash';
import { isRecord } from '../../shared/isRecord';
import type { Env } from './env';
import { HttpError, json, noContent, readJson } from './http';
import { describeAccount } from './admins';
import { hasPepper, keyed } from './pepper';
import { enforceBurstLimit } from './rateLimit';
import { base64url, seal, unseal } from './seal';
import { first } from './sql';

/** How long a finished sign-in's code may be traded for the session. */
export const CODE_MS = 2 * 60 * 1000;
const SESSION_MS = 365 * 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 1024;

export const randomToken = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

/**
 * Makes or finds the account and gives the code that opens a session for it, once: a random
 * part, kept as its hash, and the person's name sealed under it.
 */
export async function giveCode(env: Env, user: string, name: string, device: string) {
  const code = randomToken();
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO users (id, created_at, last_seen_at) VALUES (?1, ?2, ?2)
       ON CONFLICT (id) DO UPDATE SET last_seen_at = ?2`,
    ).bind(user, now),
    env.DB.prepare(
      'INSERT INTO sign_in_codes (code_hash, user, device, created_at) VALUES (?1, ?2, ?3, ?4)',
    ).bind(await keyed(env, code), user, device, now),
  ]);
  return `${code}.${await seal(env, code, name)}`;
}

/**
 * POST /auth/session {code, secret}: the session, the person's first name and their account,
 * for the browser that began the sign-in alone: a code sent to someone else is refused.
 */
export async function startSession(request: Request, env: Env) {
  await enforceBurstLimit(request, env, env.LOGIN_LIMITER, 'session');
  const body = await readJson(request, MAX_BODY_BYTES);
  const given = isRecord(body) && typeof body.code === 'string' ? body.code : '';
  const secret = isRecord(body) && typeof body.secret === 'string' ? body.secret : '';
  if (!SIGN_IN_CODE.test(given) || !SIGN_IN_SECRET.test(secret)) {
    throw new HttpError(400, 'Invalid code');
  }
  const [code = '', sealed = ''] = given.split('.');
  const now = Date.now();
  const row = await first(
    env.DB.prepare(
      'DELETE FROM sign_in_codes WHERE code_hash = ?1 AND created_at >= ?2 AND device = ?3 RETURNING user',
    ).bind(await keyed(env, code), now - CODE_MS, await sha256(secret)),
  );
  if (typeof row?.user !== 'string') {
    throw new HttpError(401, 'The code was used, has expired or is of another browser');
  }
  const token = randomToken();
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)',
  )
    .bind(await keyed(env, token), row.user, now, now + SESSION_MS)
    .run();
  const name = (await unseal(env, code, sealed)) ?? '';
  return json({ token, name, ...describeAccount(env, row.user) }, 200, {
    'Cache-Control': 'no-store',
  });
}

function bearer(request: Request) {
  return /^Bearer ([\w-]{20,100})$/.exec(request.headers.get('Authorization') ?? '')?.[1];
}

/**
 * The account a request's session names; a 401 without a valid one. The same statement marks
 * the account as seen now, which keeps it from the deletion of idle accounts.
 */
export async function requireUser(request: Request, env: Env) {
  const token = bearer(request);
  const row =
    token && hasPepper(env)
      ? await first(
          env.DB.prepare(
            `UPDATE users SET last_seen_at = ?2 WHERE id = (
               SELECT user FROM sessions WHERE token_hash = ?1 AND expires_at > ?2
             ) RETURNING id`,
          ).bind(await keyed(env, token), Date.now()),
        )
      : null;
  if (typeof row?.id !== 'string') throw new HttpError(401, 'Not signed in');
  return row.id;
}

/** DELETE /auth/session: the session ends; the account stays. */
export async function endSession(request: Request, env: Env) {
  const token = bearer(request);
  if (token && hasPepper(env)) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1')
      .bind(await keyed(env, token))
      .run();
  }
  return noContent();
}
