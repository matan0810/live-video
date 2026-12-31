import {
  PROBLEM_TEXT,
  acknowledgeLimits,
  type LinkStatus,
  type SourceResult,
} from '../../shared/linkStatus';
import { draftSources, type DraftChannel } from './drafts';
import type { StreamProblem } from '../../shared/streamProblems';
import type { StreamCheckState } from './useStreamChecks';

/**
 * How a channel is doing, for the dot beside its name. Four colours, each with one meaning:
 * green works, amber works but with something to know, red does not work (or has no link),
 * grey not checked.
 */
export type Tone = 'good' | 'warn' | 'bad' | 'unknown';

export interface Health {
  tone: Tone;
  text: string;
}

/** The latest daily check: undefined while loading, 'unavailable' when it did not load. */
export type DailyCheck = LinkStatus | null | undefined | 'unavailable';

/** One link as best known: from a check just run here, else the daily check. */
type LinkState =
  | { kind: 'ok'; detail?: string }
  | { kind: 'limited'; limits: string }
  /** `isHereOnly`: it answered the daily check, so this may be this browser or place alone. */
  | { kind: 'down'; text: string; isHereOnly: boolean }
  | { kind: 'checking' }
  | { kind: 'unknown' };

const UNKNOWN: Health = { tone: 'unknown', text: 'לא נבדק' };

function describeLimits(source: SourceResult) {
  return source.problems.map((problem) => PROBLEM_TEXT[problem]).join(', ');
}

/** What a check from the browser cannot see, and so cannot clear. */
const UNSEEN_HERE: readonly StreamProblem[] = ['no-audio', 'low-quality', 'hevc-only'];

function linkState(live: StreamCheckState | undefined, daily: SourceResult | undefined): LinkState {
  if (live === 'checking') return { kind: 'checking' };
  const dailyLimited = daily?.state === 'limited';
  const isUnseen = daily?.problems.some((problem) => UNSEEN_HERE.includes(problem));
  if (live && !(live.isWorking && isUnseen)) {
    if (live.isWorking) return { kind: 'ok', detail: live.detail };
    // A stream with limits (HEVC) may simply not play in the browser that ran the check.
    if (daily && dailyLimited) return { kind: 'limited', limits: describeLimits(daily) };
    // It answered the daily check but not this browser: not the same as dead.
    if (daily?.state === 'ok') {
      return { kind: 'down', text: 'נכשל בבדיקה כאן, תקין בבדיקה היומית', isHereOnly: true };
    }
    return { kind: 'down', text: `לא עובד (${live.detail})`, isHereOnly: false };
  }
  if (!daily) return { kind: 'unknown' };
  if (daily.state === 'ok') return { kind: 'ok' };
  if (dailyLimited) return { kind: 'limited', limits: describeLimits(daily) };
  if (daily.state === 'abroad') return { kind: 'unknown' };
  return {
    kind: 'down',
    text:
      daily.state === 'problems'
        ? `אי אפשר לצפות: ${describeLimits(daily)}`
        : `לא עובד (${daily.detail})`,
    isHereOnly: false,
  };
}

const isUsable = (state: LinkState) => state.kind === 'ok' || state.kind === 'limited';

/** One link, with how it is doing in words. */
export interface LinkHealth extends Health {
  url: string;
}

function describeLink(state: LinkState): Health {
  switch (state.kind) {
    case 'ok':
      return { tone: 'good', text: state.detail ?? 'תקין' };
    case 'limited':
      return { tone: 'warn', text: `עובד עם הגבלות: ${state.limits}` };
    case 'down':
      return {
        tone: state.isHereOnly ? 'warn' : 'bad',
        text: state.text,
      };
    case 'checking':
      return { tone: 'unknown', text: 'בודק…' };
    case 'unknown':
      return UNKNOWN;
  }
}

function statesOf(
  draft: DraftChannel,
  daily: DailyCheck,
  checks: ReadonlyMap<string, StreamCheckState>,
): { url: string; state: LinkState }[] {
  // By link: after an edit the daily check still knows the links that stayed, and no other.
  const found =
    daily && daily !== 'unavailable'
      ? daily.channels.find((channel) => channel.id === draft.id)?.sources
      : undefined;
  return draftSources(draft).map((url) => {
    const source = found?.find((known) => known.url === url);
    return {
      url,
      state: linkState(checks.get(url), source && acknowledgeLimits(source, draft.limits)),
    };
  });
}

/** Whether no sound is all that keeps the channel from being watched, which a tag can say. */
export function isOnlySilent(draft: DraftChannel, daily: DailyCheck) {
  if (!daily || daily === 'unavailable' || draft.limits.includes('no-sound')) return false;
  const [first] = draftSources(draft);
  const source = daily.channels
    .find((channel) => channel.id === draft.id)
    ?.sources.find((known) => known.url === first);
  return (
    source?.state === 'problems' && acknowledgeLimits(source, ['no-sound']).state === 'limited'
  );
}

/** Each link of the channel, in order, with what is known of it. */
export function linkStates(
  draft: DraftChannel,
  daily: DailyCheck,
  checks: ReadonlyMap<string, StreamCheckState>,
): LinkHealth[] {
  return statesOf(draft, daily, checks).map(({ url, state }) => ({ url, ...describeLink(state) }));
}

/**
 * The channel's state as best known: what a check just run from this browser found, else
 * the daily check, with the channel's own tags taken into account.
 */
export function healthOf(
  draft: DraftChannel,
  daily: DailyCheck,
  checks: ReadonlyMap<string, StreamCheckState>,
): Health {
  if (draftSources(draft).length === 0) return { tone: 'bad', text: 'בלי קישור' };

  const states = statesOf(draft, daily, checks).map(({ state }) => state);

  if (states.some((state) => state.kind === 'checking')) return { tone: 'unknown', text: 'בודק…' };
  if (states.every((state) => state.kind === 'unknown')) return UNKNOWN;

  const [first, ...backups] = states;
  if (first === undefined) return UNKNOWN;
  const hasWorkingBackup = backups.some(isUsable);

  if (first.kind === 'ok') {
    const isBackupBroken = backups.some((state) => state.kind === 'down');
    return isBackupBroken
      ? { tone: 'warn', text: 'עובד, הגיבוי שבור' }
      : { tone: 'good', text: 'תקין' };
  }
  if (first.kind === 'limited') {
    return { tone: 'warn', text: `עובד עם הגבלות: ${first.limits}` };
  }
  if (hasWorkingBackup) return { tone: 'warn', text: 'הקישור הראשי שבור, הגיבוי עובד' };
  if (first.kind === 'down') {
    return { tone: first.isHereOnly ? 'warn' : 'bad', text: first.text };
  }
  return UNKNOWN;
}

/** What the "problems" filter lists: broken or partly broken, not merely unknown. */
export const isProblem = (health: Health) => health.tone === 'bad' || health.tone === 'warn';
