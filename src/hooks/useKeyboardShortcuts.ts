import { useEffect, useRef } from 'react';
import { keyName } from '../keyName';
import { isAdminOpen } from '../siteAddress';

/**
 * Maps keys by name (keyName.ts, e.g. "KeyF" or a remote's "ChannelUp") to actions. Codes are used
 * instead of characters so shortcuts work the same on a Hebrew keyboard layout.
 */
export type KeyboardShortcuts = Readonly<Record<string, () => void>>;

const TYPING_ELEMENTS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO', 'AUDIO']);

function isHandledByTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  // Form fields need the keys for typing, and a focused <video> or <audio> has its own key controls.
  return TYPING_ELEMENTS.has(target.tagName) || target.isContentEditable;
}

/**
 * Enter presses the button or link it is on, and Space a button reached with the keyboard. A
 * button clicked with the mouse also keeps the focus; there Space stays a shortcut, so picking
 * a channel and pressing Space pauses.
 */
function isPressingControl(name: string, target: EventTarget | null, isKeyboardFocus: boolean) {
  if (!(target instanceof Element)) return false;
  if (name === 'Enter') return target.closest('button, a') !== null;
  return name === 'Space' && isKeyboardFocus && target.closest('button') !== null;
}

/** Registers global keyboard shortcuts. Pass a memoized map to avoid re-subscribing. */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcuts) {
  // Asked when the focus arrives: by the time a key is down, browsers call any focus visible.
  const isKeyboardFocus = useRef(false);
  useEffect(() => {
    const handleFocus = ({ target }: FocusEvent) => {
      isKeyboardFocus.current = target instanceof Element && target.matches(':focus-visible');
    };
    document.addEventListener('focusin', handleFocus);
    return () => document.removeEventListener('focusin', handleFocus);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isHandledByTarget(event.target)) return;
      // A window over the page, or the admin area, has the keys to itself.
      if (isAdminOpen() || document.querySelector('dialog[open]')) return;
      const name = keyName(event);
      if (isPressingControl(name, event.target, isKeyboardFocus.current)) return;
      const action = shortcuts[name];
      if (!action) return;
      event.preventDefault();
      action();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}
