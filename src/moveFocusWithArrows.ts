import type { KeyboardEvent } from 'react';
import { nextInDirection, type Direction } from './focus';
import { keyName } from './keyName';

const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

/**
 * Arrows move between the buttons of an area, for a remote control or a keyboard. The keys go
 * no further, so they do not also switch channel or skip. Give the result to `onKeyDown`.
 */
export function moveFocusWithArrows(event: KeyboardEvent<HTMLElement>) {
  const direction = DIRECTIONS[keyName(event.nativeEvent)];
  if (!direction) return;
  event.preventDefault();
  event.stopPropagation();
  const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  const current = buttons.find((button) => button === document.activeElement);
  if (!current) {
    buttons[0]?.focus();
    return;
  }
  const others = buttons.filter((button) => button !== current);
  const boxes = others.map((button) => button.getBoundingClientRect());
  const next = nextInDirection(current.getBoundingClientRect(), boxes, direction);
  if (next === null) return;
  others[next]?.focus({ preventScroll: true });
  others[next]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
