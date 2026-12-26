import { isPlace } from '../../shared/channels/places';
import { isRecord } from '../../shared/isRecord';
import { CHANNEL_GROUPS, CHANNEL_LANGUAGES, CHANNEL_LIMITS } from '../../shared/channels/types';
import { storedChoice, storedString } from '../hooks/storedValues';
import type { DraftChannel } from './drafts';

const STORAGE_KEY = 'live-video:unsaved-channels';

/** Edits not saved yet, with what they were made on. */
export interface UnsavedDrafts {
  drafts: DraftChannel[];
  /** The saved list they started from, to count the changes and to go back to. */
  saved: DraftChannel[];
  /** When that list was saved; null when not known. */
  base: string | null;
}

function parseDraft(value: unknown): DraftChannel | null {
  if (!isRecord(value)) return null;
  const text = (name: keyof DraftChannel) => storedString(value[name]);
  const [key, id, name, nameEn] = [text('key'), text('id'), text('name'), text('nameEn')];
  const [short, logo, sourcesText] = [text('short'), text('logo'), text('sourcesText')];
  const group = storedChoice(value.group, CHANNEL_GROUPS);
  const language = storedChoice(value.language, ['', ...CHANNEL_LANGUAGES]);
  const place = value.place === '' || isPlace(value.place) ? value.place : null;
  const { limits: tags } = value;
  const limits = Array.isArray(tags)
    ? CHANNEL_LIMITS.filter((limit) => tags.includes(limit))
    : null;
  if (key === null || id === null || name === null || nameEn === null) return null;
  if (short === null || logo === null || sourcesText === null) return null;
  if (group === null || language === null || place === null || limits === null) return null;
  return { key, id, name, nameEn, short, logo, language, place, limits, group, sourcesText };
}

/** All of them or null: a list with a channel missing must not be saved over the whole one. */
function parseDrafts(value: unknown): DraftChannel[] | null {
  if (!Array.isArray(value)) return null;
  const drafts = value.map(parseDraft).filter((draft) => draft !== null);
  return drafts.length === value.length ? drafts : null;
}

export function parseUnsavedDrafts(value: unknown): UnsavedDrafts | null {
  if (!isRecord(value)) return null;
  const drafts = parseDrafts(value.drafts);
  const saved = parseDrafts(value.saved);
  return drafts && saved ? { drafts, saved, base: storedString(value.base) } : null;
}

/**
 * The edits wait in this tab, through signing in again at Google or a refresh, and go with it.
 * Storage may be full or turned off: then they are lost with the page, as they would be anyway.
 */
export function readUnsavedDrafts(): UnsavedDrafts | null {
  try {
    return parseUnsavedDrafts(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function keepUnsavedDrafts(unsaved: UnsavedDrafts | null) {
  try {
    if (unsaved) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(unsaved));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do: see readUnsavedDrafts.
  }
}
