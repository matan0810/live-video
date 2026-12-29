import { useCallback, useEffect, useState } from 'react';
import type { SiteMessage } from '../../shared/siteMessage';
import { API_URL, fetchMessage } from '../api/client';
import { useIsAdminOpen } from '../hooks/useAddress';
import { useLocalStorage } from '../hooks/useLocalStorage';

const storedNumber = (value: unknown) => (typeof value === 'number' ? value : null);
/** The longest wait a browser's timer can hold. */
const LONGEST_TIMER_MS = 2 ** 31 - 1;

/**
 * The admin's message, or null: none, over, or closed on this device. Asked for on opening
 * and on coming back to the page or from the admin area; without an answer the site goes on as it was.
 */
export function useSiteMessage() {
  const [message, setMessage] = useState<SiteMessage | null>(null);
  // A message is known by its end, which no two share.
  const [closed, setClosed] = useLocalStorage('live-video:closed-message', 0, storedNumber);
  const isAdminOpen = useIsAdminOpen();

  useEffect(() => {
    if (!API_URL || isAdminOpen) return;
    const ask = () => {
      if (document.visibilityState === 'visible') {
        fetchMessage()
          .then(setMessage)
          .catch(() => undefined);
      }
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => document.removeEventListener('visibilitychange', ask);
  }, [isAdminOpen]);

  useEffect(() => {
    if (!message) return;
    const left = Math.max(0, message.until - Date.now());
    const timer = setTimeout(() => setMessage(null), Math.min(left, LONGEST_TIMER_MS));
    return () => clearTimeout(timer);
  }, [message]);

  const close = useCallback(() => {
    if (message) setClosed(message.until);
  }, [message, setClosed]);

  return { message: message && message.until !== closed ? message : null, close };
}
