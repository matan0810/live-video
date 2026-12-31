import { describe, expect, it } from 'vitest';
import { channelVerdict, type LinkStatus, type SourceResult } from '../../shared/linkStatus';
import { createEmptyDraft } from './drafts';
import { checkProgress, withBrowserChecks } from './manualCheck';
import type { StreamCheckState } from './useStreamChecks';

const URL_A = 'https://example.com/a.m3u8';
const draft = { ...createEmptyDraft(URL_A, 'ערוץ'), id: 'one' };

const daily = (source: Partial<SourceResult>): LinkStatus => ({
  checkedAt: '2026-12-31T00:00:00Z',
  from: 'רשימת הערוצים',
  channels: [
    {
      id: 'one',
      name: 'ערוץ',
      sources: [{ url: URL_A, state: 'ok', detail: 'OK', problems: [], ...source }],
    },
  ],
});
const here = (isWorking: boolean) =>
  new Map<string, StreamCheckState>([[URL_A, { isWorking, detail: 'HTTP 404' }]]);
const verdict = (status: LinkStatus | null, checks: Map<string, StreamCheckState>) =>
  withBrowserChecks([draft], status, checks).map((result) => channelVerdict(result.sources));

describe('withBrowserChecks', () => {
  it('takes a link that works here over a failure abroad', () => {
    expect(verdict(daily({ state: 'abroad' }), here(true))).toEqual(['ok']);
  });

  it('keeps what the browser cannot see, such as no sound', () => {
    const silent = daily({ state: 'problems', problems: ['no-audio'] });
    expect(verdict(silent, here(true))).toEqual(['problems']);
  });

  it('reports a link that fails here, unless it merely has limits', () => {
    expect(verdict(daily({}), here(false))).toEqual(['down']);
    const hevc = daily({ state: 'limited', problems: ['hevc-only'] });
    expect(verdict(hevc, here(false))).toEqual(['limited']);
  });

  it('works without a daily check, and leaves out what nobody has checked', () => {
    expect(verdict(null, here(true))).toEqual(['ok']);
    expect(verdict(null, new Map())).toEqual([]);
  });
});

describe('checkProgress', () => {
  it('counts the links answered and still on the way', () => {
    expect(checkProgress([draft], here(true))).toEqual({ total: 1, done: 1, running: 0 });
    const running = new Map<string, StreamCheckState>([[URL_A, 'checking']]);
    expect(checkProgress([draft], running)).toEqual({ total: 1, done: 0, running: 1 });
  });
});
