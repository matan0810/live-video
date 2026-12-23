/**
 * Which sections are folded. Stored as a list of ids: a section's id when the viewer folded
 * it, and "open:<id>" when they opened one that starts folded. So a section the viewer never
 * touched follows its default, even when that default changes.
 */
interface FoldableSection {
  id: string;
  /** Starts folded until the viewer opens it. */
  startsFolded?: boolean;
}

const opened = (id: string) => `open:${id}`;

export function isFolded(section: FoldableSection, stored: readonly string[]): boolean {
  if (stored.includes(section.id)) return true;
  return section.startsFolded === true && !stored.includes(opened(section.id));
}

export function withFoldToggled(section: FoldableSection, stored: readonly string[]): string[] {
  const others = stored.filter((entry) => entry !== section.id && entry !== opened(section.id));
  return [...others, isFolded(section, stored) ? opened(section.id) : section.id];
}

/** Folds or opens all the given sections at once; the choices for any others stay. */
export function withAllFolded(
  sections: readonly FoldableSection[],
  stored: readonly string[],
  fold: boolean,
): string[] {
  const touched = new Set(sections.flatMap(({ id }) => [id, opened(id)]));
  const others = stored.filter((entry) => !touched.has(entry));
  return [...others, ...sections.map(({ id }) => (fold ? id : opened(id)))];
}
