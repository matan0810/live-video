import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyDraft } from './drafts';
import { keepUnsavedDrafts, parseUnsavedDrafts, readUnsavedDrafts } from './unsavedDrafts';

const draft = {
  ...createEmptyDraft('https://a.example/live.m3u8', 'א'),
  language: 'en' as const,
  limits: ['no-sound' as const],
};
const unsaved = { drafts: [draft], saved: [], base: '2026-12-01T00:00:00.000Z' };

describe('edits not saved yet', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('come back as they were, until dropped', () => {
    expect(readUnsavedDrafts()).toBeNull();
    keepUnsavedDrafts(unsaved);
    expect(readUnsavedDrafts()).toEqual(unsaved);
    keepUnsavedDrafts(null);
    expect(readUnsavedDrafts()).toBeNull();
  });

  it('are dropped whole when any of them is damaged', () => {
    const damaged = [
      { ...draft, group: 'x' },
      { ...draft, name: 5 },
      { ...draft, limits: '' },
      null,
    ];
    for (const bad of damaged) {
      expect(parseUnsavedDrafts({ ...unsaved, drafts: [draft, bad] })).toBeNull();
    }
    expect(parseUnsavedDrafts('x')).toBeNull();
    store.set('live-video:unsaved-channels', '{');
    expect(readUnsavedDrafts()).toBeNull();
  });

  it('do without storage that is full or turned off', () => {
    vi.stubGlobal('sessionStorage', undefined);
    expect(() => keepUnsavedDrafts(unsaved)).not.toThrow();
    expect(readUnsavedDrafts()).toBeNull();
  });
});
