import {
  acknowledgeLimits,
  type ChannelResult,
  type LinkStatus,
  type SourceResult,
} from '../../shared/linkStatus';
import { draftSources, type DraftChannel } from './drafts';
import type { StreamCheckState } from './useStreamChecks';

type Daily = LinkStatus | null | undefined | 'unavailable';

/** How many of the listed links a check from this browser has answered, or is still on. */
export function checkProgress(
  drafts: readonly DraftChannel[],
  checks: ReadonlyMap<string, StreamCheckState>,
) {
  const states = [...new Set(drafts.flatMap(draftSources))].map((url) => checks.get(url));
  return {
    total: states.length,
    done: states.filter((state) => state !== undefined && state !== 'checking').length,
    running: states.filter((state) => state === 'checking').length,
  };
}

function sourceResult(
  url: string,
  daily: SourceResult | undefined,
  here: StreamCheckState | undefined,
): SourceResult | null {
  if (here === undefined || here === 'checking') return daily ?? null;
  if (here.isWorking) {
    // The browser only sees that it answers: no sound or a poor picture stay as found.
    const hasFindings = daily?.state === 'limited' || daily?.state === 'problems';
    return hasFindings ? daily : { url, state: 'ok', detail: 'OK', problems: [] };
  }
  // A stream with limits (HEVC) may simply not play in this browser.
  if (daily?.state === 'limited') return daily;
  return { url, state: 'down', detail: here.detail, problems: [] };
}

/**
 * The channels as the board shows them after a check from this browser: what it found, on top
 * of what the daily check knows. A channel with a link neither has seen is left out.
 */
export function withBrowserChecks(
  drafts: readonly DraftChannel[],
  daily: Daily,
  checks: ReadonlyMap<string, StreamCheckState>,
): ChannelResult[] {
  const known = daily && daily !== 'unavailable' ? daily.channels : [];
  return drafts.flatMap((draft) => {
    const result = known.find((channel) => channel.id === draft.id);
    const sources = draftSources(draft).map((url) => {
      const found = result?.sources.find((source) => source.url === url);
      return sourceResult(url, found && acknowledgeLimits(found, draft.limits), checks.get(url));
    });
    if (!sources.every((source) => source !== null)) return [];
    return [{ id: draft.id, name: draft.name, sources }];
  });
}
