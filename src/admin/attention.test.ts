import { describe, expect, it } from 'vitest';
import type { LinkStatus, SourceState } from '../../shared/linkStatus';
import type { Report } from '../../shared/reports';
import { checkProgress, isStale, sortByAttention } from './attention';
import { toDraft } from './drafts';
import type { StreamCheckState } from './useStreamChecks';

const link = (id: string) => `https://example.com/${id}.m3u8`;
const draft = (id: string, sources = [link(id)]) =>
  toDraft({ id, name: id, short: id, group: 'world', sources });
const daily = (states: Record<string, SourceState>): LinkStatus => ({
  checkedAt: '2026-12-31T00:00:00Z',
  from: 'list',
  channels: Object.entries(states).map(([id, state]) => ({
    id,
    name: id,
    sources: [
      { url: link(id), state, detail: '', problems: state === 'limited' ? ['hevc-only'] : [] },
    ],
  })),
});
const report = (id: string, channelId: string): Report => ({
  id,
  channelId,
  channelName: channelId,
  reason: 'not-working',
  createdAt: '2026-12-31T00:00:00Z',
});
const none = new Map<string, StreamCheckState>();

describe('sortByAttention', () => {
  it('sorts by what there is to do', () => {
    const drafts = [
      draft('fine'),
      draft('dead'),
      draft('limits'),
      draft('empty', []),
      draft('far'),
    ];
    const status = daily({ fine: 'ok', dead: 'down', limits: 'limited', far: 'abroad' });
    const sorted = sortByAttention(drafts, [], status, none);
    expect(sorted.urgent.map((item) => item.draft?.id)).toEqual(['dead']);
    expect(sorted.notable.map((item) => item.draft.id)).toEqual(['limits', 'empty']);
    expect([sorted.good, sorted.unchecked]).toEqual([1, 1]);
  });

  it('puts all the reports of a channel on its one line, also when it works', () => {
    const reports = [report('1', 'fine'), report('2', 'fine'), report('3', 'gone')];
    const { urgent, good } = sortByAttention([draft('fine')], reports, daily({ fine: 'ok' }), none);
    expect(urgent.map((item) => [item.draft?.id, item.reports.length])).toEqual([
      ['fine', 2],
      [undefined, 1],
    ]);
    expect(good).toBe(0);
  });

  it('keeps a broken channel in its place while it is checked, and lets it go once it works', () => {
    const drafts = [draft('dead')];
    const status = daily({ dead: 'down' });
    const checking = new Map<string, StreamCheckState>([[link('dead'), 'checking']]);
    expect(sortByAttention(drafts, [], status, checking).urgent[0]?.health?.text).toBe('בודק…');
    const works = new Map([[link('dead'), { isWorking: true, detail: 'תקין' }]]);
    expect(sortByAttention(drafts, [], status, works)).toMatchObject({ urgent: [], good: 1 });
  });
});

describe('checkProgress', () => {
  it('counts each link once', () => {
    const checks = new Map<string, StreamCheckState>([
      [link('a'), { isWorking: true, detail: '' }],
      [link('b'), 'checking'],
    ]);
    const drafts = [draft('a'), draft('b'), draft('c'), draft('again', [link('a')])];
    expect(checkProgress(drafts, checks)).toEqual({ total: 3, done: 1, running: 1 });
  });
});

describe('isStale', () => {
  it('flags a daily check that missed its day', () => {
    const at = '2026-12-01T00:00:00Z';
    expect(isStale(at, Date.parse('2026-12-02T10:00:00Z'))).toBe(false);
    expect(isStale(at, Date.parse('2026-12-02T13:00:00Z'))).toBe(true);
  });
});
