import { describe, expect, it, vi } from 'vitest';
import type { SavedList } from '../../shared/channels/savedList';
import { refreshList } from './refreshList';

const list = (id: string, savedAt: string | null = null): SavedList => ({
  channels: [{ id, name: id, short: id, group: 'world', sources: [] }],
  savedAt,
});
const down = () => Promise.reject(new Error('down'));
const gives = (value: SavedList) => () => Promise.resolve(value);
const DAY_1 = '2026-12-01T00:00:00.000Z';
const DAY_2 = '2026-12-02T00:00:00.000Z';

async function refresh(
  current: SavedList | null,
  saved: () => Promise<SavedList>,
  published: () => Promise<SavedList>,
) {
  const shown: SavedList[] = [];
  const hasList = await refreshList(current, { saved, published }, (next) => shown.push(next));
  return { shown, hasList };
}

describe('refreshList', () => {
  it('takes what the Worker has, even over a list with a later time', async () => {
    const saved = list('saved', DAY_1);
    const result = await refresh(list('kept', DAY_2), gives(saved), down);
    expect(result).toEqual({ shown: [saved], hasList: true });
  });

  it('leaves an unchanged list alone, and does not ask for the copy', async () => {
    const published = vi.fn(down);
    const result = await refresh(list('same', DAY_1), gives(list('same', DAY_1)), published);
    expect(result).toEqual({ shown: [], hasList: true });
    expect(published).not.toHaveBeenCalled();
  });

  it('keeps the links array of a channel whose links did not change', async () => {
    const kept = list('one', DAY_1);
    const renamed = list('one', DAY_2);
    if (renamed.channels[0]) renamed.channels[0].name = 'New name';
    const { shown } = await refresh(kept, gives(renamed), down);
    expect(shown).toEqual([renamed]);
    expect(shown[0]?.channels[0]?.sources).toBe(kept.channels[0]?.sources);
  });

  it('shows the published copy on a first visit while the Worker is slow', async () => {
    const slow = () => new Promise<SavedList>((resolve) => setTimeout(resolve, 5, list('saved')));
    const { shown } = await refresh(null, slow, gives(list('copy')));
    expect(shown.map(({ channels }) => channels[0]?.id)).toEqual(['copy', 'saved']);
  });

  it('never lets a late copy replace the Worker answer', async () => {
    const late = () => new Promise<SavedList>((resolve) => setTimeout(resolve, 5, list('copy')));
    const { shown } = await refresh(null, gives(list('saved')), late);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(shown).toEqual([list('saved')]);
  });

  it('without the Worker, takes a newer published copy and keeps a newer own one', async () => {
    const newer = await refresh(list('kept', DAY_1), down, gives(list('copy', DAY_2)));
    expect(newer.shown).toEqual([list('copy', DAY_2)]);
    const older = await refresh(list('kept', DAY_2), down, gives(list('copy', DAY_1)));
    expect(older).toEqual({ shown: [], hasList: true });
  });

  it('says so when there is nothing to show, and never empties a kept list', async () => {
    expect(await refresh(null, down, down)).toEqual({ shown: [], hasList: false });
    const empty = gives({ channels: [], savedAt: null });
    expect(await refresh(list('kept'), empty, down)).toEqual({ shown: [], hasList: true });
  });
});
