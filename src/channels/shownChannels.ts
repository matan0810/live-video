import type { CatalogChannel } from './index';

/**
 * The channels to list: those with a link, or all if the viewer asked for them. The one open now
 * is always there, so that a shared link to it still opens it.
 */
export function shownChannels(
  channels: readonly CatalogChannel[],
  showsUnavailable: boolean,
  activeChannelId: string | null,
): readonly CatalogChannel[] {
  if (showsUnavailable) return channels;
  return channels.filter(({ id, sources }) => sources.length > 0 || id === activeChannelId);
}
