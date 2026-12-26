import { describe, expect, it } from 'vitest';
import { healthCheck, nextStep, pageCheck, targets } from './uptime';

describe('the weekly check that the site is up', () => {
  it('takes the site for up only when it is the site', () => {
    expect(pageCheck(200, '<body><div id="root"></div></body>')).toBeUndefined();
    expect(pageCheck(200, '<h1>Site not found</h1>')).toBeDefined();
    expect(pageCheck(404, '<div id="root">')).toBe('answered 404');
  });

  it('takes the server for up only when it says it is well', () => {
    expect(healthCheck(200, '{"ok":true}')).toBeUndefined();
    expect(healthCheck(200, 'a page')).toBeDefined();
    expect(healthCheck(500, '{"error":"Internal error"}')).toBe('answered 500');
  });

  it('asks the server too, once its address is known', () => {
    expect(targets(undefined)).toHaveLength(1);
    expect(targets('https://api.example/').map((target) => target.url)).toContain(
      'https://api.example/health',
    );
  });

  it('opens one issue for an outage and closes it once over', () => {
    expect(nextStep(true, false)).toBe('open');
    expect(nextStep(true, true)).toBe('none');
    expect(nextStep(false, true)).toBe('close');
    expect(nextStep(false, false)).toBe('none');
  });
});
