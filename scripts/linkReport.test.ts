import { describe, expect, it } from 'vitest';
import {
  channelVerdict,
  failedState,
  formatReport,
  needsAttention,
  type SourceResult,
} from './linkReport.ts';

const source = (state: SourceResult['state'], extra: Partial<SourceResult> = {}): SourceResult => ({
  url: `https://a.example/${state}.m3u8`,
  state,
  detail: state === 'down' ? 'HTTP 404' : 'OK',
  problems: state === 'problems' ? ['no-audio'] : [],
  ...extra,
});

describe('channelVerdict', () => {
  it('judges a channel by its links', () => {
    expect(channelVerdict([source('ok')])).toBe('ok');
    expect(channelVerdict([source('down'), source('ok')])).toBe('partial');
    expect(channelVerdict([source('ok'), source('problems')])).toBe('partial');
    expect(channelVerdict([source('problems'), source('down')])).toBe('problems');
    expect(channelVerdict([source('down'), source('abroad')])).toBe('down');
    expect(channelVerdict([source('abroad')])).toBe('abroad');
    expect(channelVerdict([source('down'), source('limited', { problems: ['hevc-only'] })])).toBe(
      'limited',
    );
    expect(channelVerdict([])).toBe('no-link');
  });
});

describe('needsAttention', () => {
  it('flags only channels viewers cannot watch', () => {
    const channel = (sources: SourceResult[]) => ({ name: 'A', id: 'a', sources });
    expect(
      needsAttention([channel([source('down'), source('ok')]), channel([source('abroad')])]),
    ).toBe(false);
    expect(needsAttention([channel([source('problems')])])).toBe(true);
    expect(needsAttention([channel([]), channel([source('limited')])])).toBe(false);
    expect(needsAttention([channel([source('down')])])).toBe(true);
  });
});

describe('formatReport', () => {
  it('groups channels and explains each broken link', () => {
    const report = formatReport(
      [
        { name: 'Silent', id: 'silent', sources: [source('problems')] },
        { name: 'Kan', id: 'kan', sources: [source('abroad')] },
        { name: 'Fine', id: 'fine', sources: [source('ok')] },
        { name: 'Waiting', id: 'waiting', sources: [] },
      ],
      'הרשימה שבניהול',
    );
    expect(report).toContain('### עונים, אבל אי אפשר לצפות');
    expect(report).toContain('קישור ראשי: בלי קול');
    // It becomes a public issue: no channel's link in it.
    expect(report).not.toContain('https://');
    expect(report).toContain('### לא ניתן לבדוק מחוץ לישראל');
    expect(report).not.toContain('Fine');
    expect(report).toContain('### בלי קישור (מוצגים לצופים כלא זמינים)');
  });
});

describe('failedState', () => {
  const on = (host: string) => `https://${host}/any`;

  it('says nothing about a host that answers 403 abroad', () => {
    expect(failedState(on('d198ztbnlup2iq.cloudfront.net'), 'HTTP 403')).toBe('abroad');
  });

  it('still reports that host when it fails in another way', () => {
    expect(failedState(on('d198ztbnlup2iq.cloudfront.net'), 'HTTP 404')).toBe('down');
    expect(failedState(on('d198ztbnlup2iq.cloudfront.net'), 'TimeoutError')).toBe('down');
  });

  it('takes any failure of an Israel-only host as unknown, and any other as down', () => {
    expect(failedState(on('kancdn.medonecdn.net'), 'TimeoutError')).toBe('abroad');
    expect(failedState(on('example.com'), 'HTTP 403')).toBe('down');
  });
});
