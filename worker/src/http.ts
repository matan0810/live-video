import { isRecord } from '../../shared/isRecord';
import type { Env } from './env';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** CORS headers for an allowed origin; none at all for any other origin. */
export function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((entry) => entry.trim());
  if (!origin || !allowedOrigins.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    // Without this the browser hides from the site how long a refusal lasts.
    'Access-Control-Expose-Headers': 'Retry-After',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/** An answer the browser may not keep, unless `headers` says that it may. */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

export function noContent() {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

/** Reads a body declared as JSON, refusing anything larger than `maxBytes`. */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  // Another site can have a browser send plain text here without asking first; not JSON.
  const type = request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') throw new HttpError(415, 'Request body must be JSON');
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    throw new HttpError(413, 'Request body is too large');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Request body is not valid JSON');
  }
}

/** A 429 that says how long to wait (`Retry-After`, in seconds). */
export function tooMany(seconds: number) {
  return new HttpError(429, 'Too many requests, try again later', {
    'Retry-After': String(seconds),
  });
}

/**
 * The fields of an object a client sent, refusing any this server does not know: a typo or a
 * probe is told so, never quietly dropped. The value of a field is not echoed.
 */
export function onlyFields(data: unknown, known: readonly string[]): Record<string, unknown> {
  if (!isRecord(data)) throw new HttpError(400, 'The request must be an object');
  if (Object.keys(data).some((name) => !known.includes(name))) {
    throw new HttpError(400, 'Unknown field');
  }
  return data;
}
