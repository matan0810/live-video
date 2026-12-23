import type { Env } from './env';
import { HttpError } from './http';

const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
/** Long enough for the site to open after Google sends the admin back. */
const SIGN_IN_CODE_MS = 60_000;
const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(text: string) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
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

/** Whether a "<expiry>" and signature are ours and still good; `text` is what was signed. */
async function isLive(
  secret: string | undefined,
  expiry: string,
  text: string,
  signature: string,
  now: number,
) {
  const expiresAt = Number(expiry);
  if (!secret || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  return isEqualConstantTime(signature, await sign(secret, text));
}

export async function isCorrectPassword(env: Env, candidate: unknown) {
  if (typeof candidate !== 'string' || !env.ADMIN_PASSWORD) return false;
  // Hashing first makes both sides the same length, whatever was typed.
  return isEqualConstantTime(await sha256Hex(candidate), await sha256Hex(env.ADMIN_PASSWORD));
}

/**
 * A password session is "<expiry>.<signature>", signed with the admin password itself,
 * so changing the password signs every such session out.
 */
export async function createSessionToken(env: Env, now = Date.now()) {
  const expiresAt = now + SESSION_MS;
  return `${expiresAt}.${await sign(env.ADMIN_PASSWORD, `session:${expiresAt}`)}`;
}

/** The addresses in ADMIN_EMAILS, which may be separated by commas, spaces or lines. */
function adminEmails(env: Env) {
  return (env.ADMIN_EMAILS ?? '')
    .toLowerCase()
    .split(/[\s,;]+/)
    .filter((email) => email.includes('@'));
}

export function isGoogleSetUp(env: Env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) && adminEmails(env).length > 0;
}

/** The admin with this address, as sessions name them (a hash, not the address); or null. */
export async function findAdmin(env: Env, email: string): Promise<string | null> {
  return adminEmails(env).includes(email.toLowerCase()) ? sha256Hex(email.toLowerCase()) : null;
}

async function isStillAdmin(env: Env, admin: string) {
  const known = await Promise.all(adminEmails(env).map(sha256Hex));
  return known.includes(admin);
}

/**
 * Google sessions are "<expiry>.<admin>.<signature>", signed with the Google client's secret.
 * They name the admin, so taking an address off ADMIN_EMAILS signs that admin out. The code
 * that goes back through the address bar is the same with a minute to live, and buys only a
 * session, so nothing left in the browser's history can be used.
 */
async function createGoogleToken(env: Env, kind: 'code' | 'google', admin: string, now: number) {
  const expiresAt = now + (kind === 'code' ? SIGN_IN_CODE_MS : SESSION_MS);
  const signature = await sign(env.GOOGLE_CLIENT_SECRET ?? '', `${kind}:${expiresAt}:${admin}`);
  return `${expiresAt}.${admin}.${signature}`;
}

async function readGoogleToken(env: Env, kind: 'code' | 'google', token: string, now: number) {
  const [expiry = '', admin = '', signature = ''] = token.split('.');
  const text = `${kind}:${expiry}:${admin}`;
  const isOurs = await isLive(env.GOOGLE_CLIENT_SECRET, expiry, text, signature, now);
  return isOurs && (await isStillAdmin(env, admin)) ? admin : null;
}

export function createSignInCode(env: Env, admin: string, now = Date.now()) {
  return createGoogleToken(env, 'code', admin, now);
}

/** A session for a code the callback has just given out. */
export async function exchangeSignInCode(env: Env, code: unknown, now = Date.now()) {
  const admin = typeof code === 'string' ? await readGoogleToken(env, 'code', code, now) : null;
  if (admin === null) throw new HttpError(401, 'Not signed in');
  return createGoogleToken(env, 'google', admin, now);
}

export async function requireAdmin(request: Request, env: Env, now = Date.now()) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const parts = token.split('.');
  let isValid = false;
  if (parts.length === 3) {
    isValid = (await readGoogleToken(env, 'google', token, now)) !== null;
  } else if (parts.length === 2) {
    const [expiry = '', signature = ''] = parts;
    isValid = await isLive(env.ADMIN_PASSWORD, expiry, `session:${expiry}`, signature, now);
  }
  if (!isValid) throw new HttpError(401, 'Not signed in');
}
