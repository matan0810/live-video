export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Boxes may touch or overlap by a hair (rounding, a focused one drawn larger). */
const TOLERANCE_PX = 4;

const middle = (start: number, end: number) => (start + end) / 2;

/**
 * Which box a press of an arrow leads to, as on a television: the nearest one that way.
 * Sideways stays in the row; up and down prefer the box most directly above or below.
 * Returns its index, or null at the edge.
 */
export function nextInDirection(from: Box, boxes: readonly Box[], direction: Direction) {
  let best: { index: number; cost: number } | null = null;
  boxes.forEach((box, index) => {
    const isVertical = direction === 'up' || direction === 'down';
    const gap = {
      up: from.top - box.bottom,
      down: box.top - from.bottom,
      left: from.left - box.right,
      right: box.left - from.right,
    }[direction];
    if (gap < -TOLERANCE_PX) return;
    const isInRow = box.top < from.bottom && box.bottom > from.top;
    if (!isVertical && !isInRow) return;
    const aside = isVertical
      ? Math.abs(middle(box.left, box.right) - middle(from.left, from.right))
      : 0;
    // The next row wins over a farther one, however well placed.
    const cost = Math.max(gap, 0) * 1000 + aside;
    if (!best || cost < best.cost) best = { index, cost };
  });
  return (best as { index: number } | null)?.index ?? null;
}
