import type { Env } from './env';
import { keyed } from './pepper';

// The person's first name crosses from Google's answer to the site inside the one-time code
// itself, sealed, so the address does not show it and the database never holds it, not even
// for the code's two minutes.

export const base64url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export const fromBase64url = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// Each code is random and seals one text, so its key is used once and a fixed nonce is safe.
const ONCE = { name: 'AES-GCM', iv: new Uint8Array(12) };

async function keyOf(env: Env, code: string): Promise<CryptoKey> {
  const hex = await keyed(env, `seal:${code}`);
  const raw = Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** A text only this Worker can read again, and only with the code it was sealed for. */
export async function seal(env: Env, code: string, text: string): Promise<string> {
  const plain = new TextEncoder().encode(text);
  return base64url(
    new Uint8Array(await crypto.subtle.encrypt(ONCE, await keyOf(env, code), plain)),
  );
}

/** The sealed text, or undefined when it was changed or belongs to another code. */
export async function unseal(env: Env, code: string, sealed: string): Promise<string | undefined> {
  try {
    const plain = await crypto.subtle.decrypt(ONCE, await keyOf(env, code), fromBase64url(sealed));
    return new TextDecoder().decode(plain);
  } catch {
    return undefined;
  }
}

// What is kept sealed in the database may be sealed again with the same key, for the same
// owner, so each time gets a nonce of its own, which goes in front of it.
const NONCE_BYTES = 12;

/** A text to keep in the database, which only this Worker can read, and only for its owner. */
export async function sealFor(env: Env, owner: string, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const key = await keyOf(env, `kept:${owner}`);
  const plain = new TextEncoder().encode(text);
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return base64url(new Uint8Array([...iv, ...new Uint8Array(sealed)]));
}

/** The kept text, or null when it was changed or is another's. */
export async function unsealFor(env: Env, owner: string, kept: string): Promise<string | null> {
  try {
    const bytes = fromBase64url(kept);
    const iv = bytes.slice(0, NONCE_BYTES);
    const key = await keyOf(env, `kept:${owner}`);
    const sealed = bytes.slice(NONCE_BYTES);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}
