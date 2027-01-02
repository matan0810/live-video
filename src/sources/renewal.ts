import type { ProviderFailure } from './provider';

const MINUTE_MS = 60_000;
/** Links are asked for again this long before they end, or sooner when they are short lived. */
const MARGIN_MS = 5 * MINUTE_MS;
/** However short the links it gives, a server is not asked by itself more often than this. */
const MIN_GAP_MS = MINUTE_MS;
/** After each time in a row that it gave nothing; the last one goes on. */
const RETRY_MS = [1, 2, 5, 10, 30].map((minutes) => minutes * MINUTE_MS);

/** How asking a server went. */
export interface Outcome {
  answeredAt: number;
  /** Until when what it gave holds; null with nothing given. */
  expiresAt: number | null;
  failure: ProviderFailure | null;
  /** How many times in a row it gave nothing. */
  failures: number;
}

/** When to ask by itself again; null for never, as a key that was refused stays refused. */
export function nextAskAt({ answeredAt, expiresAt, failure, failures }: Outcome): number | null {
  if (failure === 'refused') return null;
  if (failure !== null || expiresAt === null) {
    return answeredAt + (RETRY_MS[Math.min(failures, RETRY_MS.length) - 1] ?? MIN_GAP_MS);
  }
  const margin = Math.min(MARGIN_MS, (expiresAt - answeredAt) / 10);
  return Math.max(answeredAt + MIN_GAP_MS, expiresAt - margin);
}

/**
 * Whether to ask as the viewer comes back to the tab: a phone stops a hidden page's timers. With
 * no links left there is no waiting for the next turn, only for the shortest gap.
 */
export function asksOnReturn(outcome: Outcome, now: number) {
  const next = nextAskAt(outcome);
  if (next === null) return false;
  const isOver = outcome.expiresAt === null || outcome.expiresAt <= now;
  return now >= next || (isOver && now >= outcome.answeredAt + MIN_GAP_MS);
}
