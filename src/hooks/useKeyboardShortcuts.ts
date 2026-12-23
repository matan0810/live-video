import { useEffect } from 'react';
import { keyName } from '../keyName';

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

/** Registers global keyboard shortcuts. Pass a memoized map to avoid re-subscribing. */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcuts) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isHandledByTarget(event.target)) return;
      const name = keyName(event);
      // Enter presses the button it is on; it is a shortcut only elsewhere.
      if (name === 'Enter' && event.target instanceof Element && event.target.closest('button, a'))
        return;
      const action = shortcuts[name];
      if (!action) return;
      event.preventDefault();
      action();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}
