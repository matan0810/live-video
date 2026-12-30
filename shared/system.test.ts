import { describe, expect, it } from 'vitest';
import { parseSystemStatus } from './system';

const status = {
  version: '2.27.0',
  deployedAt: 1_798_000_000_000,
  databaseBytes: 90_112,
  failures: 2,
  lastFailure: '2026-12-26',
};

describe('how the server is doing', () => {
  it('is read as sent, without fields of its own', () => {
    expect(parseSystemStatus({ ...status, extra: 'x' })).toEqual(status);
  });

  it('says that a part is not known rather than show something else', () => {
    const odd = { version: 'latest', deployedAt: 0, databaseBytes: '9', lastFailure: '2026-99-99' };
    expect(parseSystemStatus({ ...odd, failures: 0 })).toEqual({
      version: null,
      deployedAt: null,
      databaseBytes: null,
      failures: 0,
      lastFailure: null,
    });
  });

  it('is nothing without the count of failures', () => {
    expect(parseSystemStatus({ ...status, failures: -1 })).toBeNull();
    expect(parseSystemStatus(null)).toBeNull();
  });
});
