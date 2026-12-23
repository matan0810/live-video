import {
  displayName,
  SIGN_IN_SECRET,
  SIGNED_IN_PATH,
  type SignInProblem,
} from '../../shared/account';
import { isRecord } from '../../shared/isRecord';
import type { Env } from './env';
import { hasPepper, keyed } from './pepper';
import { enforceBurstLimit } from './rateLimit';
import { base64url, fromBase64url } from './seal';
import { giveCode, randomToken } from './session';
import { first } from './sql';

/**
 * Signing in with Google, by OpenID Connect's code flow with PKCE, the one method of all the
 * owner's sites. The Worker keeps no name and no address: an account is the keyed hash of
 * Google's id. https://developers.google.com/identity/openid-connect/openid-connect
 */
const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const CALLBACK_PATH = '/auth/google/callback';
/** How long a person may take at Google. */
export const SIGN_IN_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 10_000;

function redirect(location: string) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

const giveUp = (env: Env, problem: SignInProblem) =>
  redirect(`${env.SITE_URL}#${SIGNED_IN_PATH}?error=${problem}`);

/** Google repeats it inside the ID token; made from the state, so there is nothing to keep. */
const nonceOf = (env: Env, state: string) => keyed(env, `nonce:${state}`);

const callbackUrl = (request: Request) => new URL(CALLBACK_PATH, request.url).href;

function readSetup(env: Env) {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = env;
  return id && secret && hasPepper(env) ? { id, secret } : null;
}

/** These are pages a person is looking at: back to the site with a reason, never a bare error. */
async function orGiveUp(env: Env, run: () => Promise<Response>) {
  try {
    return await run();
  } catch (error) {
    console.error('Google sign-in failed', error);
    return giveUp(env, 'failed');
  }
}

/** GET /auth/google?device=<hash>: to Google, for the browser that holds the hash's secret. */
export function startGoogleSignIn(request: Request, env: Env) {
  return orGiveUp(env, async () => {
    const client = readSetup(env);
    if (!client) return giveUp(env, 'unavailable');
    const device = new URL(request.url).searchParams.get('device') ?? '';
    if (!SIGN_IN_SECRET.test(device)) return giveUp(env, 'failed');
    await enforceBurstLimit(request, env, env.LOGIN_LIMITER, 'google');

    const [state, verifier] = [randomToken(), randomToken()];
    await env.DB.prepare(
      'INSERT INTO sign_ins (state_hash, verifier, device, created_at) VALUES (?1, ?2, ?3, ?4)',
    )
      .bind(await keyed(env, state), verifier, device, Date.now())
      .run();
    const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const query = new URLSearchParams({
      client_id: client.id,
      redirect_uri: callbackUrl(request),
      response_type: 'code',
      scope: 'openid profile',
      state,
      nonce: await nonceOf(env, state),
      code_challenge: base64url(new Uint8Array(challenge)),
      code_challenge_method: 'S256',
      // Always asks which account: the browser may be signed in to several.
      prompt: 'select_account',
    });
    return redirect(`${AUTHORIZE_URL}?${query}`);
  });
}

/** Who an ID token is for, or null when it is not one Google made for this very sign-in. */
function readIdToken(token: unknown, clientId: string, nonce: string) {
  const payload = typeof token === 'string' ? token.split('.')[1] : undefined;
  if (!payload) return null;
  const claims: unknown = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
  if (!isRecord(claims)) return null;
  const isForUs =
    ISSUERS.some((issuer) => issuer === claims.iss) &&
    claims.aud === clientId &&
    typeof claims.exp === 'number' &&
    claims.exp * 1000 > Date.now() &&
    claims.nonce === nonce;
  if (!isForUs || typeof claims.sub !== 'string' || !claims.sub) return null;
  return { id: claims.sub, name: displayName(claims.given_name ?? claims.name) };
}

/** GET /auth/google/callback: Google's answer, traded for a one-time code of our own. */
export function finishGoogleSignIn(request: Request, env: Env) {
  return orGiveUp(env, async () => {
    const client = readSetup(env);
    if (!client) return giveUp(env, 'unavailable');
    const query = new URL(request.url).searchParams;
    const state = query.get('state') ?? '';
    // Taken once: a second visit to the same address finds nothing.
    const started = await first(
      env.DB.prepare(
        'DELETE FROM sign_ins WHERE state_hash = ?1 AND created_at >= ?2 RETURNING verifier, device',
      ).bind(await keyed(env, state), Date.now() - SIGN_IN_MS),
    );
    if (typeof started?.verifier !== 'string' || typeof started.device !== 'string') {
      return giveUp(env, 'failed');
    }
    const code = query.get('code');
    if (!code) return giveUp(env, query.get('error') === 'access_denied' ? 'cancelled' : 'failed');

    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        code,
        client_id: client.id,
        client_secret: client.secret,
        redirect_uri: callbackUrl(request),
        grant_type: 'authorization_code',
        code_verifier: started.verifier,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`Google refused the sign-in code: HTTP ${response.status}`);
      return giveUp(env, 'failed');
    }
    const body: unknown = await response.json();
    // The token comes straight from Google over https, in answer to our own secret, so its
    // origin is known without checking its signature (OpenID Connect Core, 3.1.3.7).
    const idToken = isRecord(body) ? body.id_token : null;
    const who = readIdToken(idToken, client.id, await nonceOf(env, state));
    if (!who) return giveUp(env, 'failed');
    const user = await keyed(env, `google:${who.id}`);
    const siteCode = await giveCode(env, user, who.name, started.device);
    return redirect(`${env.SITE_URL}#${SIGNED_IN_PATH}/${siteCode}`);
  });
}
