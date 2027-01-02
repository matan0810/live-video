import type { Channel } from '../channels';

/** What a player needs of a channel. */
export type Playable = Pick<Channel, 'id' | 'sources' | 'given'>;

const lasting = ({ sources, given }: Playable) =>
  sources.filter((source) => !given?.includes(source));

/**
 * Whether all that changed in a channel is links that hold for a while: renewed, or over. What
 * plays from the old ones goes on, and the new ones wait until it stops.
 */
export function isRenewal(before: Playable, after: Playable) {
  const [old, now] = [lasting(before), lasting(after)];
  return (
    before.id === after.id &&
    old.length === now.length &&
    old.every((source, index) => source === now[index])
  );
}
