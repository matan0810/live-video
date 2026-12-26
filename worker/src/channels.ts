import { parseChannels } from '../../shared/channels/parseChannels';
import { isRecord } from '../../shared/isRecord';
import { requireAdmin } from './admins';
import { KV_KEYS, type Env } from './env';
import { HttpError, json, readJson } from './http';

const MAX_CHANNELS_BYTES = 256 * 1024;

/** The saved list and when it was saved, which is kept with it so the two can never disagree. */
async function readSaved(env: Env) {
  const { value, metadata } = await env.KV.getWithMetadata<{ savedAt?: string }>(KV_KEYS.channels);
  return { text: value, savedAt: metadata?.savedAt ?? null };
}

export async function getChannels(env: Env) {
  const { text, savedAt } = await readSaved(env);
  const channels: unknown = text === null ? null : JSON.parse(text);
  return json({ channels, savedAt }, 200, { 'Cache-Control': 'public, max-age=60' });
}

/** When the list being saved over was itself saved; undefined when the site does not say. */
function parseBase(value: unknown): string | null | undefined {
  if (value === undefined || value === null) return value;
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) return value;
  throw new HttpError(400, 'Invalid base');
}

export async function saveChannels(request: Request, env: Env) {
  await requireAdmin(request, env);
  const body = await readJson(request, MAX_CHANNELS_BYTES);
  const { channels: sent, base: sentBase } = isRecord(body) ? body : {};
  const base = parseBase(sentBase);
  let channels;
  try {
    channels = parseChannels(sent ?? null);
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : 'Invalid channel list');
  }
  // This is the only list there is: a mistake must not leave viewers with nothing.
  if (channels.length === 0) throw new HttpError(400, 'The channel list cannot be empty');

  const previous = await readSaved(env);
  // Saved from somewhere else since this one was opened. Only a newer list counts: KV may show
  // an old one for a minute after a save, which is no reason to refuse the next.
  if (
    base !== undefined &&
    previous.savedAt &&
    Date.parse(previous.savedAt) > Date.parse(base ?? '1970-01-01')
  ) {
    throw new HttpError(409, 'The list was saved from somewhere else meanwhile');
  }
  if (previous.text) await env.KV.put(KV_KEYS.previousChannels, previous.text);
  const savedAt = new Date().toISOString();
  await env.KV.put(KV_KEYS.channels, JSON.stringify(channels), { metadata: { savedAt } });
  return json({ channels, savedAt });
}
