import { AREAS, isArea, type Area } from '../../shared/channels/places';
import type { Channel } from './index';

/** Channels under one subheading; null for those of no particular area. */
export interface AreaPart<T extends Channel> {
  area: Area | null;
  channels: T[];
}

const areaOf = ({ place }: Channel): Area | null => (place && isArea(place) ? place : null);

/** Channels by area, each area keeping the list's order; those without one come last. */
export function areaParts<T extends Channel>(channels: readonly T[]): AreaPart<T>[] {
  return [...AREAS, null]
    .map((area) => ({ area, channels: channels.filter((channel) => areaOf(channel) === area) }))
    .filter((part) => part.channels.length > 0);
}
