import { isRecord } from '../../shared/isRecord';
import { goBack, pushOver, replaceOver } from '../siteAddress';

/**
 * The admin area's screens. The last four are under "more" on a phone. "order" is a step in from
 * the channels that has to be left before anything else is opened.
 */
export const SCREENS = [
  'attention',
  'channels',
  'order',
  'add',
  'more',
  'message',
  'uses',
  'system',
  'log',
] as const;
export type Screen = (typeof SCREENS)[number];

/** Those a phone reaches from "more", with a way back to it. */
export const MORE_SCREENS: readonly Screen[] = ['message', 'uses', 'system', 'log'];

/**
 * Where the admin is. It is kept in the browser's history, not in the address, so the phone's
 * Back closes a channel or a screen before it leaves the admin area.
 */
export interface AdminPlace {
  /** Null until one is chosen: the area opens where there is something to do. */
  screen: Screen | null;
  /** The key of the channel being edited. */
  channel: string | null;
  /** How many steps in from the way into the admin area. */
  depth: number;
}

const START: AdminPlace = { screen: null, channel: null, depth: 0 };

export function readPlace(state: unknown): AdminPlace {
  const kept = isRecord(state) && isRecord(state.admin) ? state.admin : null;
  if (!kept) return START;
  return {
    screen: SCREENS.find((screen) => screen === kept.screen) ?? null,
    channel: typeof kept.channel === 'string' ? kept.channel : null,
    depth: typeof kept.depth === 'number' && kept.depth > 0 ? Math.floor(kept.depth) : 0,
  };
}

/** Another tab: takes the place of this one, so that Back does not retrace every tab. */
export function openScreen(place: AdminPlace, screen: Screen) {
  replaceOver({ admin: { ...place, screen, channel: null } });
}

/** A step in, which Back undoes. */
export function enterScreen(place: AdminPlace, screen: Screen) {
  pushOver({ admin: { screen, channel: null, depth: place.depth + 1 } });
}

export function openChannel(place: AdminPlace, channel: string, screen = place.screen) {
  // From one channel to the next, beside the list: one step back closes either.
  if (place.channel) replaceOver({ admin: { ...place, screen, channel } });
  else pushOver({ admin: { screen, channel, depth: place.depth + 1 } });
}

/** Closes the channel, or goes back to "more". */
export function stepBack(place: AdminPlace) {
  if (place.depth > 0) goBack();
  else openScreen(place, 'more');
}
