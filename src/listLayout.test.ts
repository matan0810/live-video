import { describe, expect, it } from 'vitest';
import { DEFAULT_LIST_LAYOUT, parseListLayout } from './listLayout';

describe('parseListLayout', () => {
  it('reads a known layout and refuses anything else', () => {
    expect(parseListLayout('logos')).toBe('logos');
    expect(parseListLayout('grid')).toBeNull();
    expect(parseListLayout({ rows: true })).toBeNull();
  });

  it('is rows until the viewer chooses', () => {
    expect(DEFAULT_LIST_LAYOUT).toBe('rows');
  });
});
