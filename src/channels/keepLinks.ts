import type { CatalogChannel } from './index';

const isSame = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((link, at) => link === b[at]);

/**
 * The channels, with the array of links each had before wherever its links are the same: the
 * player starts over when that array changes, not when another channel is edited.
 */
export function keepLinks(
  channels: readonly CatalogChannel[],
  before: readonly CatalogChannel[],
): CatalogChannel[] {
  const known = new Map(before.map(({ id, sources }) => [id, sources]));
  return channels.map((channel) => {
    const sources = known.get(channel.id);
    return sources && sources !== channel.sources && isSame(sources, channel.sources)
      ? { ...channel, sources }
      : channel;
  });
}
