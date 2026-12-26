import { useEffect } from 'react';
import type { Use } from '../../shared/usage';
import { useAccount } from '../account/context';
import { API_URL, sendUse } from '../api/client';
import { asksNotToCount, readCounted } from './counted';

const STORAGE_KEY = 'live-video:counted';

/** Notes it as counted today. False if it was, or if this device cannot remember. */
function markCounted(use: Use) {
  try {
    const { day, uses } = readCounted(localStorage.getItem(STORAGE_KEY), Date.now());
    if (uses.includes(use)) return false;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ day, uses: [...uses, use] }));
    return true;
  } catch {
    // It would count again on every visit.
    return false;
  }
}

/**
 * Counts a use while `isOn`, once a day for this device: that it happened, and never which
 * channel or who. Not an admin's, nor in a browser that asks not to be followed; only on the
 * built site, since working on it is not using it.
 */
export function useCounted(use: Use, isOn: boolean) {
  const { account, isFinishing } = useAccount();
  const isLeftOut = isFinishing || account?.isAdmin === true;
  useEffect(() => {
    if (!isOn || isLeftOut || !import.meta.env.PROD || !API_URL) return;
    if (asksNotToCount(navigator) || !markCounted(use)) return;
    sendUse(use).catch(() => undefined);
  }, [use, isOn, isLeftOut]);
}
