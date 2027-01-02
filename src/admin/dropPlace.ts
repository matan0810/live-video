export interface RowBox {
  top: number;
  height: number;
}

/** How far a row may be dragged: from the first place of its group to the last. */
export function keepInGroup(rows: readonly RowBox[], from: number, shift: number) {
  const [row, first, last] = [rows[from], rows[0], rows.at(-1)];
  if (!row || !first || !last) return 0;
  const lowest = last.top + last.height - row.height - row.top;
  return Math.min(Math.max(shift, first.top - row.top), lowest);
}

/** The place a row dragged by `shift` takes: past each one whose middle its edge has crossed. */
export function dropPlace(rows: readonly RowBox[], from: number, shift: number) {
  const row = rows[from];
  if (!row) return from;
  const top = row.top + shift;
  const bottom = top + row.height;
  const middle = ({ top: start, height }: RowBox) => start + height / 2;
  const before = rows.slice(0, from).filter((other) => top < middle(other)).length;
  const after = rows.slice(from + 1).filter((other) => bottom > middle(other)).length;
  return from - before + after;
}

/** How many rows aside one at `index` makes room while another goes `from` a place `to` another. */
export function roomFor(index: number, from: number, to: number) {
  if (index > from && index <= to) return -1;
  if (index < from && index >= to) return 1;
  return 0;
}
