import { describe, expect, it } from 'vitest';
import { isFolded, withAllFolded, withFoldToggled } from './foldedSections';

const open = { id: 'israel' };
const folded = { id: 'language-ru', startsFolded: true };

describe('folded sections', () => {
  it('follows the default until the viewer chooses', () => {
    expect(isFolded(open, [])).toBe(false);
    expect(isFolded(folded, [])).toBe(true);
  });

  it('remembers folding and opening, and going back', () => {
    for (const section of [open, folded]) {
      const once = withFoldToggled(section, ['world']);
      expect(isFolded(section, once)).toBe(!isFolded(section, []));
      const twice = withFoldToggled(section, once);
      expect(isFolded(section, twice)).toBe(isFolded(section, []));
      expect(twice).toContain('world');
    }
  });

  it('folds and opens all at once, leaving the other tab alone', () => {
    const all = [open, folded];
    const closed = withAllFolded(all, ['open:language-ru', 'radio-world'], true);
    expect(all.every((section) => isFolded(section, closed))).toBe(true);
    const reopened = withAllFolded(all, closed, false);
    expect(all.some((section) => isFolded(section, reopened))).toBe(false);
    expect(reopened).toContain('radio-world');
  });

  it('keeps the choice when the default changes with the language', () => {
    const stored = withFoldToggled(folded, []);
    expect(isFolded({ id: folded.id, startsFolded: false }, stored)).toBe(false);
  });
});
