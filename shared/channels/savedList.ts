import { isRecord } from '../isRecord.ts';
import { parseChannels } from './parseChannels.ts';
import type { CatalogChannel } from './types.ts';

/** The channel list as the Worker answers it, and as a deploy publishes a copy of it. */
export interface SavedList {
  channels: CatalogChannel[];
  /** When it was saved (ISO time); null when that is not known. */
  savedAt: string | null;
}

/** Null when malformed. Nothing saved yet is an empty list. */
export function parseSavedList(data: unknown): SavedList | null {
  if (!isRecord(data) || data.channels === undefined) return null;
  const { channels, savedAt } = data;
  const isTime = typeof savedAt === 'string' && !Number.isNaN(Date.parse(savedAt));
  try {
    return { channels: parseChannels(channels ?? []), savedAt: isTime ? savedAt : null };
  } catch {
    return null;
  }
}
