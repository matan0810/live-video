import type { Account } from '../../shared/account';
import { isRecord } from '../../shared/isRecord';
import type { Env } from './env';
import { HttpError } from './http';

const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
/** Long enough for the site to open after Google sends the viewer back. */
const SIGN_IN_CODE_MS = 60_000;
const MAX_TOKEN_CHARS = 2000;
const encoder = new TextEncoder();

/** A person as Google names them: `id` never changes, the address may. */
export interface User {
  id: string;
  email: string;
}

function toHex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(text: string) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

export function toBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** The JSON inside a base64url text; throws when it is not that. */
export function readBase64UrlJson(text: string): unknown {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
}

/** Compares two strings without leaking, through timing, where they first differ. */
export function isEqualConstantTime(a: string, b: string) {
  let difference = a.length ^ b.length;
  for (let index = 0; index < a.length; index += 1) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index % Math.max(b.length, 1));
  }
  return difference === 0;
}

async function sign(secret: string, text: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
}

export function isGoogleSetUp(env: Env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

/** Addresses in ADMIN_EMAILS may be separated by commas, spaces or lines. */
function isAdmin(env: Env, user: User) {
  const admins = (env.ADMIN_EMAILS ?? '').toLowerCase().split(/[\s,;]+/);
  return admins.includes(user.email.toLowerCase());
}

export function describeAccount(env: Env, user: User): Account {
  return { email: user.email, isAdmin: isAdmin(env, user) };
}

/**
 * Tokens are "<expiry>.<user>.<signature>", signed with the Google client's secret, so
 * nothing about viewers is stored and a new client secret signs everyone out. The code that
 * goes back through the address bar is the same with a minute to live, and buys only a
 * session, so nothing left in the browser's history can be used.
 */
type TokenKind = 'code' | 'session';

async function createToken(env: Env, kind: TokenKind, user: User, now: number) {
  const expiresAt = now + (kind === 'code' ? SIGN_IN_CODE_MS : SESSION_MS);
  const who = toBase64Url(encoder.encode(JSON.stringify({ id: user.id, email: user.email })));
  const signature = await sign(env.GOOGLE_CLIENT_SECRET ?? '', `${kind}:${expiresAt}:${who}`);
  return `${expiresAt}.${who}.${signature}`;
}

async function readToken(env: Env, kind: TokenKind, token: unknown, now: number) {
  if (!env.GOOGLE_CLIENT_SECRET || typeof token !== 'string') return null;
  if (token.length > MAX_TOKEN_CHARS) return null;
  const [expiry = '', who = '', signature = ''] = token.split('.');
  const expiresAt = Number(expiry);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return null;
  const expected = await sign(env.GOOGLE_CLIENT_SECRET, `${kind}:${expiry}:${who}`);
  if (!isEqualConstantTime(signature, expected)) return null;
  // Signed by us, so it is ours to read; checked all the same.
  const user = readBase64UrlJson(who);
  if (!isRecord(user) || typeof user.id !== 'string' || typeof user.email !== 'string') return null;
  return { id: user.id, email: user.email };
}

export function createSignInCode(env: Env, user: User, now = Date.now()) {
  return createToken(env, 'code', user, now);
}

/** A session for a code the sign-in has just given out. */
export async function exchangeSignInCode(env: Env, code: unknown, now = Date.now()) {
  const user = await readToken(env, 'code', code, now);
  if (!user) throw new HttpError(401, 'Not signed in');
  return { token: await createToken(env, 'session', user, now), ...describeAccount(env, user) };
}

export async function requireUser(request: Request, env: Env, now = Date.now()): Promise<User> {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  const user = await readToken(env, 'session', token, now);
  if (!user) throw new HttpError(401, 'Not signed in');
  return user;
}

/** Asked on every request, so taking an address off ADMIN_EMAILS works at once. */
export async function requireAdmin(request: Request, env: Env) {
  if (!isAdmin(env, await requireUser(request, env))) throw new HttpError(403, 'Not an admin');
}
