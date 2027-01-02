import { describe, expect, it } from 'vitest';
import { formatUntil } from './formatUntil';

const at = (day: number, hour: number) => new Date(2027, 0, day, hour, 12).getTime();

describe('until when links hold', () => {
  it('is the hour today, tomorrow in a word, and a date after that', () => {
    expect(formatUntil(at(2, 23), new Date(at(2, 20)), 'he')).toBe('23:12');
    expect(formatUntil(at(3, 1), new Date(at(2, 20)), 'he')).toBe('מחר, 1:12');
    expect(formatUntil(at(5, 1), new Date(at(2, 20)), 'he')).toContain('5.1.2027');
  });
});
