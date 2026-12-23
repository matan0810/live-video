import { describe, expect, it } from 'vitest';
import { nextInDirection, type Box } from './focus';

const box = (column: number, row: number, width = 80): Box => ({
  left: column * 90,
  right: column * 90 + width,
  top: row * 100,
  bottom: row * 100 + 90,
});
// Two full rows, a last one with a single box, and a wide box (a tab) above them all.
const boxes = [
  box(0, 0, 260),
  box(0, 1),
  box(1, 1),
  box(2, 1),
  box(0, 2),
  box(1, 2),
  box(2, 2),
  box(0, 3),
];
const from = (index: number, direction: 'up' | 'down' | 'left' | 'right') =>
  nextInDirection(boxes[index] ?? box(0, 0), boxes, direction);

describe('nextInDirection', () => {
  it('moves within a grid', () => {
    expect(from(1, 'right')).toBe(2);
    expect(from(3, 'left')).toBe(2);
    expect(from(2, 'down')).toBe(5);
    expect(from(5, 'up')).toBe(2);
  });

  it('goes to the nearest box of a shorter row', () => {
    expect(from(6, 'down')).toBe(7);
  });

  it('reaches what is above the grid', () => {
    expect(from(3, 'up')).toBe(0);
  });

  it('stays put at the edges, and never leaves the row sideways', () => {
    expect(from(3, 'right')).toBeNull();
    expect(from(7, 'right')).toBeNull();
    expect(from(7, 'down')).toBeNull();
  });
});
