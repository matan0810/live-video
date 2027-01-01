import { linksFor, type Overrides } from '../../shared/userSources';
import type { CatalogChannel } from '../channels';
import { kindOf, type ChannelKind } from '../channels/channelKinds';

export interface LinkedChannel {
  id: string;
  /** Null when the site's list no longer has it: its link can still be taken off. */
  channel: CatalogChannel | null;
  link: string;
}

/** The channels that were given a link, in the order of the site's list. */
export function linkedChannels(
  own: Overrides,
  channels: readonly CatalogChannel[],
): LinkedChannel[] {
  const listed = new Set(channels.map(({ id }) => id));
  const gone = Object.keys(own).filter((id) => !listed.has(id));
  return [
    ...channels.map((channel) => ({ id: channel.id, channel })),
    ...gone.map((id) => ({ id, channel: null })),
  ].flatMap(({ id, channel }) => {
    const [link] = linksFor(own, id);
    return link ? [{ id, channel, link }] : [];
  });
}

/** The channels that can still be given one, of TV or of radio. */
export function channelsToLink(
  own: Overrides,
  channels: readonly CatalogChannel[],
  kind: ChannelKind,
): CatalogChannel[] {
  return channels.filter(
    (channel) => kindOf(channel) === kind && linksFor(own, channel.id).length === 0,
  );
}
