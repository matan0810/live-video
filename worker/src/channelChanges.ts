import type { AdminLogEntry } from '../../shared/adminLog';
import type { CatalogChannel } from '../../shared/channels/types';
import { LOG } from '../../shared/limits';

export type Change = Omit<AdminLogEntry, 'at'>;

/**
 * What a save did to the list, a line for each channel. A save that touches very many (a
 * whole list brought in at once) is one line with their number.
 */
export function channelChanges(
  before: readonly CatalogChannel[],
  after: readonly CatalogChannel[],
): Change[] {
  const old = new Map(before.map((channel) => [channel.id, channel]));
  const kept = new Set(after.map(({ id }) => id));
  const changes: Change[] = [];
  for (const channel of after) {
    const was = old.get(channel.id);
    if (!was) changes.push({ action: 'channel-added', subject: channel.name });
    else if (JSON.stringify(was) !== JSON.stringify(channel)) {
      changes.push({ action: 'channel-changed', subject: channel.name });
    }
  }
  for (const { id, name } of before) {
    if (!kept.has(id)) changes.push({ action: 'channel-removed', subject: name });
  }
  const orderBefore = before.filter(({ id }) => kept.has(id)).map(({ id }) => id);
  const orderAfter = after.filter(({ id }) => old.has(id)).map(({ id }) => id);
  if (orderBefore.some((id, index) => id !== orderAfter[index])) {
    changes.push({ action: 'channels-moved', subject: '' });
  }
  if (changes.length <= LOG.linesPerSave) return changes;
  return [{ action: 'channels-saved', subject: String(changes.length) }];
}
