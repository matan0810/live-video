import { expect, it } from 'vitest';
import { readSignInReturn } from './signInReturn';

it('reads a code or a known problem from the address', () => {
  expect(readSignInReturn('#/admin?signin=12.ab.cd')).toEqual({ code: '12.ab.cd', problem: null });
  expect(readSignInReturn('#/admin?problem=not-allowed')).toEqual({
    code: null,
    problem: 'not-allowed',
  });
});

it('shows no text of the address itself, and ignores any other address', () => {
  expect(readSignInReturn('#/admin?problem=<b>hi')).toEqual({ code: null, problem: 'failed' });
  for (const hash of ['#/admin', '#/admin?', '#/admin?add=1', '']) {
    expect(readSignInReturn(hash)).toBeNull();
  }
});
