import type { CatalogChannel } from '../../shared/channels/types';
import { toDraft, type DraftChannel } from './drafts';

export interface PastedResult {
  added: DraftChannel[];
  /** Names of those passed over: the list has a channel with their id already. */
  skipped: string[];
}

/** The pasted channels the list does not have yet. One it has is never changed by a paste. */
export function newChannels(
  drafts: readonly DraftChannel[],
  channels: readonly CatalogChannel[],
): PastedResult {
  const ids = new Set(drafts.map(({ id }) => id.trim()));
  return {
    added: channels.filter(({ id }) => !ids.has(id)).map(toDraft),
    skipped: channels.filter(({ id }) => ids.has(id)).map(({ name }) => name),
  };
}
