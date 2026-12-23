import { useMemo, useState } from 'react';
import { useKeyboardShortcuts, type KeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

/**
 * The channel guide beside the picture: opened only on purpose (its button, G, or Enter / OK
 * on a remote), and offered only where the channel list itself is hidden.
 */
export function useChannelGuide(isOffered: boolean) {
  const [isWanted, setIsWanted] = useState(false);
  // Leaving full screen closes it, so the next time starts with the picture alone.
  if (isWanted && !isOffered) setIsWanted(false);

  const shortcuts = useMemo<KeyboardShortcuts>(() => {
    const keys: KeyboardShortcuts = {
      KeyG: () => setIsWanted((current) => !current),
      Enter: () => setIsWanted(true),
    };
    return isOffered ? keys : {};
  }, [isOffered]);
  useKeyboardShortcuts(shortcuts);

  return {
    isOpen: isWanted && isOffered,
    toggle: () => setIsWanted((current) => !current),
    close: () => setIsWanted(false),
  };
}
