import { expect, it } from 'vitest';
import { liveAdminToken } from './adminSession';

it('is a session only until it expires', () => {
  expect(liveAdminToken('2000.ab12', 1999)).toBe('2000.ab12');
  expect(liveAdminToken('2000.ab12', 2000)).toBeNull();
});

it('is nothing for anything else in storage', () => {
  for (const stored of [null, 5, '', 'token', '2000', '2000.', '.ab', { token: 'x' }]) {
    expect(liveAdminToken(stored, 0)).toBeNull();
  }
});
