import type { Report } from '../../shared/reports';
import { healthOf, type DailyCheck, type Health } from './channelHealth';
import { draftSources, type DraftChannel } from './drafts';
import type { StreamCheckState } from './useStreamChecks';

type Checks = ReadonlyMap<string, StreamCheckState>;

/** A channel that needs something done, once, with everything known against it. */
export interface AttentionItem {
  key: string;
  /** Null for a report on a channel that is no longer on the list. */
  draft: DraftChannel | null;
  health: Health | null;
  reports: Report[];
}

export interface Attention {
  /** Not working, or reported by a viewer. */
  urgent: AttentionItem[];
  /** Works with something to know, or has no link on purpose. */
  notable: { draft: DraftChannel; health: Health }[];
  good: number;
  unchecked: number;
}

/** Sorts the list into what to do now, what to know, and counts of the rest. */
export function sortByAttention(
  drafts: readonly DraftChannel[],
  reports: readonly Report[],
  daily: DailyCheck,
  checks: Checks,
): Attention {
  // While a check runs a channel stays where the last answer put it, rather than jump about.
  const answered = new Map([...checks].filter(([, state]) => state !== 'checking'));
  const result: Attention = { urgent: [], notable: [], good: 0, unchecked: 0 };
  for (const draft of drafts) {
    const { tone } = healthOf(draft, daily, answered);
    const health = healthOf(draft, daily, checks);
    const own = reports.filter((report) => report.channelId === draft.id);
    const hasLink = draftSources(draft).length > 0;
    if (own.length > 0 || (tone === 'bad' && hasLink)) {
      result.urgent.push({ key: draft.key, draft, health, reports: own });
    } else if (tone === 'good') result.good += 1;
    else if (tone === 'unknown') result.unchecked += 1;
    else result.notable.push({ draft, health });
  }
  const known = new Set(drafts.map((draft) => draft.id));
  for (const report of reports) {
    if (known.has(report.channelId)) continue;
    result.urgent.push({ key: report.id, draft: null, health: null, reports: [report] });
  }
  return result;
}

/** How far a check of the whole list has come. */
export function checkProgress(drafts: readonly DraftChannel[], checks: Checks) {
  const states = [...new Set(drafts.flatMap(draftSources))].map((url) => checks.get(url));
  const running = states.filter((state) => state === 'checking').length;
  const done = states.filter((state) => state !== undefined).length - running;
  return { total: states.length, done, running };
}

/** The check runs daily; a run older than this means the workflow has stopped. */
const STALE_AFTER_MS = 36 * 60 * 60 * 1000;

export const isStale = (checkedAt: string, now: number) =>
  now - Date.parse(checkedAt) > STALE_AFTER_MS;
