import { isRecord } from './isRecord';

/**
 * What the site counts of its use, and nothing else: on how many devices each of these
 * happened in a day. Never which channel, by whom or from where. The owner decides what is here.
 */
export const USES = ['visit', 'tv', 'radio', 'recording', 'multi-view', 'big-screen'] as const;
export type Use = (typeof USES)[number];

export const isUse = (value: unknown): value is Use => USES.some((use) => use === value);

/** The day a use belongs to, the same on the device and on the server. */
export const dayOfUse = (now: number) => new Date(now).toISOString().slice(0, 10);

/** A thing's sums in the admin area: devices, each once a day. */
export interface UseSums {
  use: Use;
  week: number;
  month: number;
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function parseUseSums(data: unknown): UseSums | null {
  if (!isRecord(data)) return null;
  const { use, week, month } = data;
  return isUse(use) && isCount(week) && isCount(month) ? { use, week, month } : null;
}
