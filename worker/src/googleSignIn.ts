import {
  SIGN_IN_CODE_PARAM,
  SIGN_IN_PROBLEM_PARAM,
  type SignInProblem,
} from '../../shared/adminSignIn';
import { isRecord } from '../../shared/isRecord';
import { createSignInCode, findAdmin, isEqualConstantTime, isGoogleSetUp } from './auth';
import type { Env } from './env';
import { enforceBurstLimit } from './rateLimit';

/**
 * Signing in with Google, by OpenID Connect's code flow: the Worker sends the admin to
 * Google, Google sends them back with a code, and the Worker trades it for who they are.
 * https://developers.google.com/identity/openid-connect/openid-connect
 */
const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const CALLBACK_PATH = '/auth/google/callback';
/** Ties the answer to the browser that asked. "__Host-": this host only, https only. */
const COOKIE = '__Host-signin';
const COOKIE_SECONDS = 10 * 60;
const TIMEOUT_MS = 10_000;

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

const randomText = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

function redirect(location: string, cookie: string) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      'Set-Cookie': `${COOKIE}=${cookie}; Path=/; Secure; HttpOnly; SameSite=Lax`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

/** Back to the site's admin area, with the one-time cookie gone. */
function backToSite(env: Env, param: string, value: string) {
  return redirect(`${env.SITE_URL}#/admin?${param}=${encodeURIComponent(value)}`, '; Max-Age=0');
}

const giveUp = (env: Env, problem: SignInProblem) =>
  backToSite(env, SIGN_IN_PROBLEM_PARAM, problem);

export async function startGoogleSignIn(request: Request, env: Env) {
  if (!isGoogleSetUp(env)) return giveUp(env, 'not-set-up');
  const [state, nonce, verifier] = [randomText(), randomText(), randomText()];
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const query = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID ?? '',
    redirect_uri: new URL(CALLBACK_PATH, request.url).href,
    response_type: 'code',
    scope: 'openid email',
    state,
    nonce,
    code_challenge: base64Url(new Uint8Array(challenge)),
    code_challenge_method: 'S256',
    // Always asks which account: the browser's first one may not be the admin's.
    prompt: 'select_account',
  });
  const cookie = `${state}.${nonce}.${verifier}; Max-Age=${COOKIE_SECONDS}`;
  return redirect(`${AUTHORIZE_URL}?${query}`, cookie);
}

function readCookie(request: Request) {
  const cookies = (request.headers.get('Cookie') ?? '').split(/;\s*/);
  const value = cookies.find((cookie) => cookie.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [state, nonce, verifier] = value?.split('.') ?? [];
  return state && nonce && verifier ? { state, nonce, verifier } : null;
}

/** The claims in an ID token; null when it is not one. */
function readClaims(idToken: unknown): Record<string, unknown> | null {
  const payload = typeof idToken === 'string' ? idToken.split('.')[1] : undefined;
  if (!payload) return null;
  const claims: unknown = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
  return isRecord(claims) ? claims : null;
}

/** The verified address of whoever signed in at Google, or null. */
async function askGoogle(
  request: Request,
  env: Env,
  code: string,
  verifier: string,
  nonce: string,
) {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID ?? '',
      client_secret: env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: new URL(CALLBACK_PATH, request.url).href,
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    console.error(`Google refused the sign-in code: HTTP ${response.status}`);
    return null;
  }
  const body: unknown = await response.json();
  // The token comes straight from Google over https, in answer to our own secret, so its
  // origin is known without checking its signature (OpenID Connect Core, 3.1.3.7).
  const claims = isRecord(body) ? readClaims(body.id_token) : null;
  const isForUs =
    claims !== null &&
    ISSUERS.some((issuer) => issuer === claims.iss) &&
    claims.aud === env.GOOGLE_CLIENT_ID &&
    typeof claims.exp === 'number' &&
    claims.exp * 1000 > Date.now() &&
    claims.nonce === nonce;
  if (!isForUs || claims.email_verified !== true) return null;
  return typeof claims.email === 'string' ? claims.email : null;
}

export async function finishGoogleSignIn(request: Request, env: Env) {
  if (!isGoogleSetUp(env)) return giveUp(env, 'not-set-up');
  const query = new URL(request.url).searchParams;
  const asked = readCookie(request);
  if (!asked || !isEqualConstantTime(query.get('state') ?? '', asked.state)) {
    return giveUp(env, 'failed');
  }
  const code = query.get('code');
  if (!code) return giveUp(env, query.get('error') === 'access_denied' ? 'cancelled' : 'failed');
  try {
    await enforceBurstLimit(request, env, env.LOGIN_LIMITER, 'google');
    const email = await askGoogle(request, env, code, asked.verifier, asked.nonce);
    if (email === null) return giveUp(env, 'failed');
    const admin = await findAdmin(env, email);
    if (admin === null) return giveUp(env, 'not-allowed');
    return backToSite(env, SIGN_IN_CODE_PARAM, await createSignInCode(env, admin));
  } catch (error) {
    // A page the admin is looking at: back to the site with a reason, never a bare error.
    console.error('Google sign-in failed', error);
    return giveUp(env, 'failed');
  }
}
