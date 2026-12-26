import { describe, expect, it, vi } from 'vitest';
import { parseChannels } from '../../shared/channels/parseChannels';
import { DAY_MS, LOG } from '../../shared/limits';
import { testDatabase } from '../test/sqlite';
import { forgetOldLines, logChanges } from './adminLog';
import { channelChanges } from './channelChanges';
import type { Env } from './env';

const channel = (id: string, name = id) => ({
  id,
  name,
  short: 'X',
  group: 'world',
  sources: ['https://a.example/live.m3u8'],
});
const list = (...channels: ReturnType<typeof channel>[]) => parseChannels(channels);

describe('what a save did', () => {
  it('is a line for each channel added, changed or removed', () => {
    const before = list(channel('a'), channel('b'), channel('c'));
    const after = list(channel('a'), channel('b', 'B2'), channel('d'));
    expect(channelChanges(before, after)).toEqual([
      { action: 'channel-changed', subject: 'B2' },
      { action: 'channel-added', subject: 'd' },
      { action: 'channel-removed', subject: 'c' },
    ]);
  });

  it('is nothing when nothing changed', () => {
    expect(channelChanges(list(channel('a')), list(channel('a')))).toEqual([]);
  });

  it('is a move only when channels that stayed changed places', () => {
    const before = list(channel('a'), channel('b'), channel('c'));
    expect(channelChanges(before, list(channel('c'), channel('a'), channel('b')))).toEqual([
      { action: 'channels-moved', subject: '' },
    ]);
    expect(channelChanges(before, list(channel('b'), channel('c')))).toEqual([
      { action: 'channel-removed', subject: 'a' },
    ]);
  });

  it('is one line when very many changed', () => {
    const many = Array.from({ length: LOG.linesPerSave + 1 }, (_, index) => channel(`c${index}`));
    expect(channelChanges([], list(...many))).toEqual([
      { action: 'channels-saved', subject: String(many.length) },
    ]);
  });
});

describe('the admin log', () => {
  const count = (db: ReturnType<typeof testDatabase>) =>
    db.raw.prepare('SELECT COUNT(*) AS n, MIN(subject) AS oldest FROM admin_log').get();
  const line = (subject: string) => ({ action: 'channel-changed', subject }) as const;

  it('has no place for who did it', () => {
    const columns = testDatabase().raw.prepare('PRAGMA table_info(admin_log)').all();
    expect(columns.map(({ name }) => name)).toEqual(['id', 'at', 'action', 'subject']);
  });

  it('keeps a line for a year, also when nothing more is done', async () => {
    const DB = testDatabase();
    await logChanges({ DB } as Env, [line('old')], 0);
    await forgetOldLines(DB, LOG.days * DAY_MS).run();
    expect(count(DB)).toMatchObject({ n: 1 });
    await forgetOldLines(DB, LOG.days * DAY_MS + 1).run();
    expect(count(DB)).toMatchObject({ n: 0 });
  });

  it('keeps the newest lines and no more', async () => {
    const DB = testDatabase();
    const lines = Array.from({ length: LOG.lines }, () => line('b'));
    await logChanges({ DB } as Env, [line('a'), ...lines]);
    expect(count(DB)).toMatchObject({ n: LOG.lines, oldest: 'b' });
  });

  it('that cannot be written does not fail what was done', async () => {
    const noise = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const DB = testDatabase();
    DB.raw.exec('DROP TABLE admin_log');
    await expect(logChanges({ DB } as Env, [line('a')])).resolves.toBeUndefined();
    noise.mockRestore();
  });
});
