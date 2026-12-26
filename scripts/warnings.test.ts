import { describe, expect, it } from 'vitest';
import { FREE, reportsSince, untold, warnings, type DayUse } from './warnings';

const NOW = Date.parse('2026-12-26T04:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const quiet: DayUse = {
  requests: 100,
  kvReads: 100,
  kvWrites: 10,
  kvDeletes: 0,
  kvLists: 0,
  rowsRead: 100,
  rowsWritten: 10,
};
const titles = (list: { title: string }[]) => list.map(({ title }) => title);

describe('the daily warnings', () => {
  it('say nothing on an ordinary day, or when nothing could be measured', () => {
    expect(warnings({ use: quiet, databaseBytes: 1000, failures: 0, reports: 0 })).toEqual([]);
    expect(warnings({})).toEqual([]);
  });

  it('tell of the highest line each measure passed', () => {
    const use = { ...quiet, kvWrites: 500, requests: FREE.requests * 0.93 };
    expect(titles(warnings({ use }))).toEqual([
      'Usage: requests passed 80% of a free day',
      'Usage: storage writes passed 50% of a free day',
    ]);
    expect(warnings({ use })[0]?.body).toContain('93%');
    expect(titles(warnings({ databaseBytes: 260_000_000 }))).toEqual([
      'Usage: the database passed 50% of its free size',
    ]);
  });

  it('tell how many requests failed and how many reports came, and no more', () => {
    const [failures, reports] = warnings({ failures: 1, reports: 1200 });
    expect(failures?.body).toMatch(/^1 request failed yesterday\./);
    expect(reports?.body).toMatch(/^1,200 reports in the last day,/);
  });

  it('are plain words and numbers: no address, no id, nothing to follow', () => {
    const use = Object.fromEntries(Object.keys(FREE).map((key) => [key, 1e9]));
    const all = warnings({
      use: { ...quiet, ...use },
      databaseBytes: 1e9,
      failures: 3,
      reports: 4,
    });
    expect(all).toHaveLength(10);
    for (const { title, body } of all)
      expect(`${title}\n${body}`).not.toMatch(/https?:|www\.|\/\/|@|[0-9a-f]{4}-|[0-9a-f]{12}/);
  });
});

describe('what was told already', () => {
  const [failure] = warnings({ failures: 1 });
  const [use] = warnings({ use: { ...quiet, kvWrites: 900 } });
  const issue = (title: string, isOpen: boolean, daysAgo: number) => ({
    number: 1,
    title,
    isOpen,
    createdAt: NOW - daysAgo * DAY_MS,
  });
  if (!failure || !use) throw new Error('nothing to tell');

  it('is not told again while its issue is open', () => {
    expect(untold([failure, use], [issue(failure.title, true, 99)], NOW)).toEqual([use]);
  });

  it('is told again once closed: a failure at once, a busy day after a month', () => {
    expect(untold([failure], [issue(failure.title, false, 1)], NOW)).toEqual([failure]);
    expect(untold([use], [issue(use.title, false, 10)], NOW)).toEqual([]);
    expect(untold([use], [issue(use.title, false, 31)], NOW)).toEqual([use]);
  });
});

describe('counting new reports', () => {
  const key = (time: number) => `report:${9_999_999_999_999 - time}-0000`;

  it('goes by the time in the key, and skips what is not a report', () => {
    const keys = [key(NOW - 1000), key(NOW - DAY_MS + 1000), key(NOW - DAY_MS - 1000)];
    expect(reportsSince([...keys, 'report:x', 'links:status', null], NOW)).toBe(2);
  });
});
