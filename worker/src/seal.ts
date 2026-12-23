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
