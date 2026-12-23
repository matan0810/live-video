import { storedChoice } from './hooks/storedValues';

/** How the channel list is laid out: a row for each channel, or a wall of logos. */
export const LIST_LAYOUTS = ['rows', 'logos'] as const;
export type ListLayout = (typeof LIST_LAYOUTS)[number];

export const DEFAULT_LIST_LAYOUT: ListLayout = 'rows';
export const LIST_LAYOUT_KEY = 'live-video:list-layout';

export const parseListLayout = (value: unknown): ListLayout | null =>
  storedChoice(value, LIST_LAYOUTS);
