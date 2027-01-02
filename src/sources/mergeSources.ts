import { linksFor, type Overrides } from '../../shared/userSources';
import type { CatalogChannel } from '../channels';
import { keepLinks } from '../channels/keepLinks';

/**
 * The channel list with a person's own links in it: theirs first, then their server's, then
 * the list's, so that each is tried when the one before it does not play.
 */
function mergeSources(
  channels: readonly CatalogChannel[],
  own: Overrides,
  provided: Overrides,
): readonly CatalogChannel[] {
  return channels.map((channel) => {
    const theirs = [...linksFor(own, channel.id), ...linksFor(provided, channel.id)];
    if (theirs.length === 0) return channel;
    const sources = [...new Set([...theirs, ...channel.sources])];
    const lasting = [...linksFor(own, channel.id), ...channel.sources];
    const given = linksFor(provided, channel.id).filter((link) => !lasting.includes(link));
    // That it works only in part was said of the list's links.
    return { ...channel, limits: undefined, sources, ...(given.length > 0 && { given }) };
  });
}

/** Merges again and again, so that a channel whose links did not change plays on. */
export function createMerger() {
  let last: readonly CatalogChannel[] = [];
  return (channels: readonly CatalogChannel[], own: Overrides, provided: Overrides) => {
    last = keepLinks(mergeSources(channels, own, provided), last);
    return last;
  };
}
