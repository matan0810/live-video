import { parseChannels } from '../../shared/channels/parseChannels';
import rawChannels from '../../src/channels/channels.json';

/** A channel's first link in the list the code ships with. */
export function bundledSource(channelId: string): string | undefined {
  return parseChannels(rawChannels).find((channel) => channel.id === channelId)?.sources[0];
}
