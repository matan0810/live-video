import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as limits from './limits';
import { REPORT_REASONS } from './reports';

const read = (path: string) => readFileSync(path, 'utf8');

function numbers(value: unknown): number[] {
  if (typeof value === 'number') return [value];
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(numbers) : [];
}

describe('the limits', () => {
  it('are all whole numbers above zero', () => {
    const all = numbers({ ...limits });
    expect(all.length).toBeGreaterThan(20);
    for (const limit of all) expect(Number.isInteger(limit) && limit > 0).toBe(true);
  });

  it('of the rate limiters are those that are deployed', () => {
    // wrangler.jsonc has comments on lines of their own, and commas after the last item.
    const config: unknown = JSON.parse(
      read('worker/wrangler.jsonc')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/,(\s*[\]}])/g, '$1'),
    );
    const expected = Object.entries(limits.PER_MINUTE).map(([name, limit]) =>
      expect.objectContaining({ name, simple: { limit, period: limits.LIMITER_SECONDS } }),
    );
    expect(config).toMatchObject({ ratelimits: expected });
  });

  it('let the longest report through, in any script', () => {
    const { channelId, channelName, note, suggestedUrl } = limits.REPORT_LIMITS;
    const report = {
      channelId: 'x'.repeat(channelId),
      channelName: 'א'.repeat(channelName),
      reason: REPORT_REASONS[0],
      note: 'א'.repeat(note),
      suggestedUrl: 'x'.repeat(suggestedUrl),
    };
    const { length } = new TextEncoder().encode(JSON.stringify(report));
    expect(length).toBeLessThanOrEqual(limits.BODY_BYTES.report);
  });

  it('leave the channel list room to double', () => {
    const { length } = new TextEncoder().encode(read('tests/fixtures/channels.json'));
    expect(length * 2).toBeLessThan(limits.BODY_BYTES.channels);
  });

  it('are what the privacy page says', () => {
    const page = read('public/privacy.html').replace(/\s+/g, ' ');
    expect(page).toContain(`חשבון שלא היה בשימוש ${limits.IDLE_YEARS} שנים נמחק אוטומטית.`);
    expect(page).toContain(
      `An account not used for ${limits.IDLE_YEARS} years is deleted automatically.`,
    );
    expect(page).toContain(`נמחק אחרי ${limits.REPORT_DAYS} יום`);
    expect(page).toContain(`deleted after ${limits.REPORT_DAYS} days`);
  });
});
