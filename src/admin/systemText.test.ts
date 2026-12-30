import { describe, expect, it } from 'vitest';
import { databaseText, failuresText, versionText } from './systemText';

const status = { version: null, deployedAt: null, databaseBytes: null };

describe('the state of the system, in words', () => {
  it('says how full the database is, and when that is not known', () => {
    expect(databaseText(90_112)).toBe('0.1 מתוך 500 מ״ב (0%)');
    expect(databaseText(250_000_000)).toContain('50%');
    expect(databaseText(null)).toBe('לא ידוע');
  });

  it('says that nothing failed, or how many and when last', () => {
    expect(failuresText({ ...status, failures: 0, lastFailure: null })).toBe(
      'אין, ב-30 הימים האחרונים',
    );
    expect(failuresText({ ...status, failures: 3, lastFailure: '2026-12-26' })).toBe(
      '3 ב-30 הימים האחרונים, האחרונה ב-26.12.2026',
    );
  });

  it('gives a version with its date, alone, or neither', () => {
    expect(versionText('2.27.0', Date.UTC(2026, 11, 29, 12))).toMatch(/^2\.27\.0 · 29\.12\.2026/);
    expect(versionText('2.27.0', null)).toBe('2.27.0');
    expect(versionText(null, null)).toBe('לא ידוע');
  });
});
