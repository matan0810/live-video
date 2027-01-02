import { useEffect, useState } from 'react';

const CONFIRM_MS = 5000;

/** What cannot be taken back asks for a second press within five seconds: one stray tap loses nothing. */
export function useSecondPress(onConfirm: () => void) {
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    if (!isConfirming) return;
    const timer = setTimeout(() => setIsConfirming(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [isConfirming]);

  const press = () => {
    setIsConfirming(!isConfirming);
    if (isConfirming) onConfirm();
  };
  return { isConfirming, press };
}
