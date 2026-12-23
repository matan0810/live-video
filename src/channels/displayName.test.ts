import { expect, it } from 'vitest';
import { displayName } from './displayName';

const base = { id: 'x', short: 'X', sources: [] };
const dw = { ...base, name: 'DW Русский', nameEn: 'DW Russian', language: 'ru' as const };
const nine = { ...base, name: 'ערוץ 9', nameEn: 'Channel 9', language: 'ru' as const };

it("shows a channel's own name to Hebrew and to its own viewers, else the English one", () => {
  expect(displayName(dw, 'he')).toBe('DW Русский');
  expect(displayName(dw, 'ru')).toBe('DW Русский');
  expect(displayName(dw, 'fr')).toBe('DW Russian');
});

it('never shows Hebrew letters outside Hebrew when there is an English name', () => {
  expect(displayName(nine, 'ru')).toBe('Channel 9');
});
