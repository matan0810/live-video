import { describe, expect, it } from 'vitest';
import { STRINGS } from '../i18n/strings';
import { buildSections } from './buildSections';
import { sampleChannels } from '../../tests/fixtures/sampleChannels';

const t = STRINGS.he;
const own = { id: 'custom-1', name: 'שלי', short: 'שלי', sources: ['https://x.example/a.m3u8'] };

describe('buildSections', () => {
  it('lists the channels by group, each once', () => {
    const sections = buildSections(sampleChannels, [], [], t, 'he');
    expect(sections.map((section) => section.id)).toEqual([
      'israel',
      'world',
      'arabic',
      'language-ru',
      'language-fr',
      'language-es',
      'language-fa',
      'languages',
      'parliaments',
      'radio-national',
      'radio-regional',
      'radio-languages',
      'radio-world',
    ]);
    const ids = sections.flatMap((section) => section.channels.map(({ id }) => id));
    expect(new Set(ids).size).toBe(sampleChannels.length);
  });

  it('puts favourites first, then the viewer own channels, without repeating them', () => {
    const sections = buildSections(sampleChannels, [own], ['dw', 'custom-1'], t, 'he');
    expect(sections[0]?.channels.map(({ id }) => id)).toEqual(['dw', 'custom-1']);
    const ids = sections.flatMap((section) => section.channels.map(({ id }) => id));
    expect(ids.filter((id) => id === 'dw')).toHaveLength(1);
    expect(sections.some((section) => section.id === 'custom')).toBe(false);
  });

  it('lists the viewer own stations apart, as "my stations", before the built-in ones', () => {
    const station = { ...own, id: 'custom-2', name: 'תחנה', group: 'radio-world' as const };
    const sections = buildSections(sampleChannels, [own, station], [], t, 'he');
    const mine = sections.filter((section) => section.id.startsWith('custom'));
    expect(mine.map((section) => [section.id, section.title])).toEqual([
      ['custom', t.myChannels],
      ['custom-radio', t.myStations],
    ]);
    expect(mine.map((section) => section.channels.map(({ id }) => id))).toEqual([
      ['custom-1'],
      ['custom-2'],
    ]);
  });

  it('opens and puts first the section in the language of the interface', () => {
    const languageSections = (language: 'he' | 'fr') =>
      buildSections(sampleChannels, [], [], STRINGS[language], language)
        .filter((section) => section.id.startsWith('language-'))
        .map((section) => [section.title, section.startsFolded]);
    expect(languageSections('he')[0]).toEqual(['רוסית', true]);
    expect(languageSections('fr')[0]).toEqual(['Français', false]);
  });

  it('keeps a language section when its channels are starred', () => {
    const sections = buildSections(sampleChannels, [], ['dw-russian', 'current-time'], t, 'he');
    const russian = sections.find((section) => section.id === 'language-ru');
    expect(russian?.channels.map(({ id }) => id)).toEqual(['euronews-ru']);
  });
});
