import { describe, expect, it } from 'vitest';
import { readSignedIn, readSignInReturn } from './account';

const kept = { token: '2000.who.ab12', email: 'a@example.com', isAdmin: true };

describe('readSignedIn', () => {
  it('is someone only until the session expires', () => {
    expect(readSignedIn(kept, 1999)).toEqual(kept);
    expect(readSignedIn(kept, 2000)).toBeNull();
  });

  it('is an admin only when it says exactly so', () => {
    expect(readSignedIn({ ...kept, isAdmin: 'yes' }, 0)?.isAdmin).toBe(false);
  });

  it('is no one for anything else in storage', () => {
    for (const stored of [null, 'x', {}, { ...kept, token: 'x' }, { ...kept, email: 5 }]) {
      expect(readSignedIn(stored, 0)).toBeNull();
    }
  });
});

describe('readSignInReturn', () => {
  it('reads a code or a known problem from the address', () => {
    expect(readSignInReturn('#signin=12.ab.cd')).toEqual({ code: '12.ab.cd', problem: null });
    expect(readSignInReturn('#signin-problem=cancelled')).toEqual({
      code: null,
      problem: 'cancelled',
    });
  });

  it('takes no text from the address, and ignores any other address', () => {
    expect(readSignInReturn('#signin-problem=<b>hi')).toEqual({ code: null, problem: 'failed' });
    for (const hash of ['', '#/admin', '#/admin?add=1']) expect(readSignInReturn(hash)).toBeNull();
  });
});
