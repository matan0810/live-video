import { describe, expect, it } from 'vitest';
import { readSignedIn, readSignInReturn } from './account';

const kept = { token: 't'.repeat(43), name: 'Dana', code: '0123-4567-89ab', isAdmin: true };

describe('readSignedIn', () => {
  it('reads an account back, and an admin only when it says exactly so', () => {
    expect(readSignedIn(kept)).toEqual(kept);
    expect(readSignedIn({ ...kept, isAdmin: 'yes' })?.isAdmin).toBe(false);
  });

  it('is no one for anything else in storage', () => {
    for (const stored of [null, 'x', {}, { ...kept, token: 'x' }, { ...kept, code: 5 }]) {
      expect(readSignedIn(stored)).toBeNull();
    }
  });

  it('cleans and caps the name', () => {
    expect(readSignedIn({ ...kept, name: ` D\u202eana${'x'.repeat(60)}` })?.name).toHaveLength(40);
    expect(readSignedIn({ ...kept, name: 5 })?.name).toBe('');
  });
});

describe('readSignInReturn', () => {
  it('reads a code or a known problem from the address', () => {
    expect(readSignInReturn('#/signed-in/ab.cd')).toEqual({ code: 'ab.cd' });
    expect(readSignInReturn('#/signed-in?error=cancelled')).toEqual({ problem: 'cancelled' });
  });

  it('takes no text from the address, and ignores any other address', () => {
    expect(readSignInReturn('#/signed-in?error=<b>hi')).toEqual({ problem: 'failed' });
    for (const hash of ['', '#/admin', '#/admin?add=1', '#/signed-inside/x']) {
      expect(readSignInReturn(hash)).toBeNull();
    }
  });
});
