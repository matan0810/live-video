import { useCallback, useEffect, useState } from 'react';

const FEEDBACK_MS = 2000;

/** Copies text, and says so for a moment after it was. */
export function useCopied(): [isCopied: boolean, copy: (text: string) => Promise<void>] {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timeout = setTimeout(() => setIsCopied(false), FEEDBACK_MS);
    return () => clearTimeout(timeout);
  }, [isCopied]);

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
    } catch {
      // Clipboard access was denied: nothing was copied, and nothing says it was.
    }
  }, []);

  return [isCopied, copy];
}
