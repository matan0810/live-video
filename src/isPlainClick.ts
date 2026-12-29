import type { MouseEvent } from 'react';

/** A press meant for this page, not one that asks for the link in a new tab or window. */
export const isPlainClick = (event: MouseEvent) =>
  !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
