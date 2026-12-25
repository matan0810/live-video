import { useEffect, type RefObject } from 'react';

/** Closes something small that is open (a menu) on Escape, or on a press anywhere outside it. */
export function useDismiss(
  isOpen: boolean,
  rootRef: RefObject<HTMLElement | null>,
  onDismiss: () => void,
) {
  useEffect(() => {
    if (!isOpen) return;
    const onEvent = (event: Event) => {
      const isEscape = event instanceof KeyboardEvent && event.key === 'Escape';
      const isOutside =
        event instanceof PointerEvent &&
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target);
      if (isEscape || isOutside) onDismiss();
    };
    document.addEventListener('pointerdown', onEvent);
    document.addEventListener('keydown', onEvent);
    return () => {
      document.removeEventListener('pointerdown', onEvent);
      document.removeEventListener('keydown', onEvent);
    };
  }, [isOpen, rootRef, onDismiss]);
}
