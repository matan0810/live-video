import { expect, it } from 'vitest';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';
import { parseSavedList } from './savedList';

const savedAt = '2026-12-23T10:00:00.000Z';

it('reads a saved list, and nothing saved yet as an empty one', () => {
  expect(parseSavedList({ channels: sampleChannels, savedAt })).toEqual({
    channels: sampleChannels,
    savedAt,
  });
  expect(parseSavedList({ channels: null, savedAt: null })).toEqual({
    channels: [],
    savedAt: null,
  });
});

it('drops a time that is not one, and refuses a malformed list', () => {
  expect(parseSavedList({ channels: [], savedAt: 'soon' })?.savedAt).toBeNull();
  expect(parseSavedList({ channels: [{}], savedAt })).toBeNull();
  expect(parseSavedList({ error: 'x' })).toBeNull();
  expect(parseSavedList('nope')).toBeNull();
});
