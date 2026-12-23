const hex = (bytes: ArrayBuffer): string =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** SHA-256 of a text, in lower-case hex: Web Crypto, so the site and the Worker share it. */
export async function sha256(text: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/**
 * HMAC-SHA256 of a text under a secret key, in lower-case hex. Unlike a bare SHA-256, a
 * short input (an internet address, Google's id) cannot be found again by trying them all
 * without the key.
 */
export async function hmac(key: string, text: string): Promise<string> {
  const secret = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return hex(await crypto.subtle.sign('HMAC', secret, new TextEncoder().encode(text)));
}
