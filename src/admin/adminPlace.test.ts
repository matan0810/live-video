import { beforeEach, describe, expect, it, vi } from 'vitest';

type Module = typeof import('./adminPlace');
let place: Module;
let entries: unknown[];
let at: number;

beforeEach(async () => {
  entries = [{ isFromSite: true }];
  at = 0;
  const history = {
    get state() {
      return entries[at];
    },
    pushState: (state: unknown) => {
      entries = [...entries.slice(0, at + 1), state];
      at += 1;
    },
    replaceState: (state: unknown) => (entries[at] = state),
    back: () => (at -= 1),
  };
  vi.stubGlobal('window', Object.assign(new EventTarget(), { history }));
  vi.stubGlobal('PopStateEvent', Event);
  vi.resetModules();
  place = await import('./adminPlace');
});

const now = () => place.readPlace(entries[at]);

describe('the place in the admin area', () => {
  it('starts with nothing chosen, whatever the history holds', () => {
    for (const state of [null, 'x', { admin: 1 }, { admin: { screen: 'nowhere', depth: -1 } }]) {
      expect(place.readPlace(state)).toEqual({ screen: null, channel: null, depth: 0 });
    }
  });

  it('changes tabs in place, and keeps that the area was opened from the site', () => {
    place.openScreen(now(), 'channels');
    place.openScreen(now(), 'add');
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ isFromSite: true });
    expect(now()).toEqual({ screen: 'add', channel: null, depth: 0 });
  });

  it('leaves putting in order for the channels, by Back or by its button', () => {
    place.openScreen(now(), 'channels');
    place.enterScreen(now(), 'order');
    expect(now()).toEqual({ screen: 'order', channel: null, depth: 1 });
    place.stepBack(now());
    expect(now()).toEqual({ screen: 'channels', channel: null, depth: 0 });
  });

  it('closes a channel by going back, also after moving to another beside the list', () => {
    place.openScreen(now(), 'channels');
    place.openChannel(now(), 'one');
    place.openChannel(now(), 'two');
    expect(now()).toEqual({ screen: 'channels', channel: 'two', depth: 1 });
    place.stepBack(now());
    expect(now()).toEqual({ screen: 'channels', channel: null, depth: 0 });
  });

  it('goes from a screen under "more" back to it, opened from there or not', () => {
    place.openScreen(now(), 'more');
    place.enterScreen(now(), 'log');
    place.stepBack(now());
    expect(now().screen).toBe('more');
    place.openScreen(now(), 'log');
    place.stepBack(now());
    expect(now().screen).toBe('more');
  });
});
