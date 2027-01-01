import { BODY_BYTES } from '../../shared/limits';
import {
  NO_SOURCES,
  parseUserSources,
  USER_SOURCES_FIELDS,
  type UserSources,
} from '../../shared/userSources';
import type { Env } from './env';
import { HttpError, json, onlyFields, readJson } from './http';
import { enforceBurstLimit } from './rateLimit';
import { sealFor, unsealFor } from './seal';
import { requireUser } from './session';
import { first } from './sql';

function parsed(text: unknown): unknown {
  try {
    return typeof text === 'string' ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** GET /me/sources: the links and the server the person set for themselves. */
export async function readSources(request: Request, env: Env) {
  const user = await requireUser(request, env);
  const row = await first(
    env.DB.prepare(
      'SELECT overrides, provider_url, provider_token FROM user_sources WHERE user = ?1',
    ).bind(user),
  );
  if (!row) return json(NO_SOURCES);
  const sealed = row.provider_token;
  const providerToken =
    typeof sealed === 'string' ? await unsealFor(env, `provider:${user}`, sealed) : null;
  const sources = parseUserSources({
    overrides: parsed(row.overrides),
    providerUrl: row.provider_url,
    providerToken,
  });
  return json(sources ?? NO_SOURCES);
}

async function keep(env: Env, user: string, sources: UserSources) {
  const { overrides, providerUrl, providerToken } = sources;
  const token =
    providerToken === null ? null : await sealFor(env, `provider:${user}`, providerToken);
  return env.DB.prepare(
    `INSERT OR REPLACE INTO user_sources (user, overrides, provider_url, provider_token)
     VALUES (?1, ?2, ?3, ?4)`,
  ).bind(user, JSON.stringify(overrides), providerUrl, token);
}

/** PUT /me/sources: in place of all that was there; nothing at all leaves no row. */
export async function saveSources(request: Request, env: Env) {
  await enforceBurstLimit(request, env, env.SOURCES_LIMITER, 'sources');
  const user = await requireUser(request, env);
  const sent = onlyFields(await readJson(request, BODY_BYTES.sources), USER_SOURCES_FIELDS);
  const sources = parseUserSources(sent);
  if (!sources) throw new HttpError(400, 'Invalid sources');
  const isEmpty = Object.keys(sources.overrides).length === 0 && sources.providerUrl === null;
  const statement = isEmpty
    ? env.DB.prepare('DELETE FROM user_sources WHERE user = ?1').bind(user)
    : await keep(env, user, sources);
  await statement.run();
  return json(sources);
}
