/** Waits between attempts to reload a stream that lost the network after it had played. */
const NETWORK_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 15_000, 15_000, 15_000];

/** A source that refuses in the middle of playing gets this many of them. */
const REFUSED_RETRIES = 2;

/** How long to wait before network retry number `attempt` (from 0), or null to give up. */
export function networkRetryDelay(attempt: number, isRefused = false): number | null {
  if (isRefused && attempt >= REFUSED_RETRIES) return null;
  return NETWORK_RETRY_DELAYS_MS[attempt] ?? null;
}

/** A server that answers with one of these refuses: asking again soon does not help, and adds up. */
const REFUSALS = [401, 403, 429];

export function isRefusal(httpStatus: number | undefined): boolean {
  return httpStatus !== undefined && REFUSALS.includes(httpStatus);
}

/** How often a channel that failed is loaded again by itself: one round. */
export const ROUND_MS = 15_000;
/** How many rounds a source that refused sits out, after each refusal: 1, 5 and 15 minutes. */
const REFUSED_ROUNDS = [4, 20, 60];

/**
 * Which of a channel's sources may be tried in the next round. One that is only down is tried
 * in every round; one that refused sits rounds out, more each time, and in the end for good.
 */
export class SourceRounds {
  private refused = new Map<string, { times: number; rounds: number }>();

  constructor(readonly sources: readonly string[]) {}

  refuse(source: string) {
    const times = this.refused.get(source)?.times ?? 0;
    this.refused.set(source, { times: times + 1, rounds: REFUSED_ROUNDS[times] ?? Infinity });
  }

  /** It plays: whatever it refused before is over. */
  accept(source: string) {
    this.refused.delete(source);
  }

  mayTry(source: string): boolean {
    return (this.refused.get(source)?.rounds ?? 0) <= 0;
  }

  /** All have failed: how long until the next round with one to try, or null for never. */
  next(): number | null {
    const wait = Math.min(
      ...this.sources.map((source) => Math.max(1, this.refused.get(source)?.rounds ?? 1)),
    );
    if (!Number.isFinite(wait)) return null;
    for (const entry of this.refused.values()) entry.rounds -= wait;
    return wait * ROUND_MS;
  }
}

/**
 * Notices video that should be moving but is not: not paused, yet its time has not
 * advanced for `stallMs`. Live streams sometimes freeze like this without any error.
 */
export class StallWatch {
  private lastTime = -1;
  private lastProgressAt = 0;

  constructor(private readonly stallMs: number) {}

  /** Call regularly; returns true once per `stallMs` while the video is stuck. */
  isStalled(now: number, currentTime: number, shouldBeMoving: boolean): boolean {
    if (!shouldBeMoving || currentTime !== this.lastTime) {
      this.lastTime = currentTime;
      this.lastProgressAt = now;
      return false;
    }
    if (now - this.lastProgressAt < this.stallMs) return false;
    this.lastProgressAt = now;
    return true;
  }
}

/**
 * Counts restarts of one source, forgetting old ones: a stream that freezes once an hour
 * is fine, one that freezes again right after each restart is broken.
 */
export class RestartBudget {
  private recent: number[] = [];

  constructor(
    private readonly maxRestarts: number,
    private readonly windowMs: number,
  ) {}

  /** Records a restart at `now`; false when the budget is spent and the source should be dropped. */
  take(now: number): boolean {
    this.recent = [...this.recent.filter((time) => now - time < this.windowMs), now];
    return this.recent.length <= this.maxRestarts;
  }
}
