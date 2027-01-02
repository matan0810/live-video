import { describe, expect, it } from 'vitest';
import { dropPlace, keepInGroup, roomFor } from './dropPlace';

const rows = [0, 1, 2, 3].map((place) => ({ top: 100 + place * 60, height: 60 }));

describe('dragging a row', () => {
  it('takes the place of each one it goes more than half way over', () => {
    expect(dropPlace(rows, 1, 0)).toBe(1);
    expect(dropPlace(rows, 1, 29)).toBe(1);
    expect(dropPlace(rows, 1, 31)).toBe(2);
    expect(dropPlace(rows, 1, 120)).toBe(3);
    expect(dropPlace(rows, 1, -31)).toBe(0);
    expect(dropPlace(rows, 3, -180)).toBe(0);
  });

  it('stays within its group', () => {
    expect(keepInGroup(rows, 1, -500)).toBe(-60);
    expect(keepInGroup(rows, 1, 500)).toBe(120);
    expect(keepInGroup(rows, 1, 10)).toBe(10);
    expect(keepInGroup([], 0, 10)).toBe(0);
  });

  it('has the rows between make room', () => {
    expect(rows.map((_, index) => roomFor(index, 0, 2))).toEqual([0, -1, -1, 0]);
    expect(rows.map((_, index) => roomFor(index, 3, 1))).toEqual([0, 1, 1, 0]);
  });
});
