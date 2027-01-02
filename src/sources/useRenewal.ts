import { useEffect } from 'react';
import { asksOnReturn, nextAskAt, type Outcome } from './renewal';

/** The longest wait a browser's timer can hold: 24 days, after which the site is asked anew. */
const LONGEST_TIMER_MS = 2 ** 31 - 1;

/** Runs at a time, or as the viewer comes back after it: a hidden page's timers may stop. */
function onceAt(time: number, run: () => void) {
  const timer = setTimeout(run, Math.min(Math.max(0, time - Date.now()), LONGEST_TIMER_MS));
  return () => clearTimeout(timer);
}

function onReturn(run: () => void) {
  const handle = () => {
    if (document.visibilityState === 'visible') run();
  };
  document.addEventListener('visibilitychange', handle);
  return () => document.removeEventListener('visibilitychange', handle);
}

/**
 * Tells when to ask the server again and when its links are over. `outcome` is null while there is
 * none or it is being asked, and the same object for as long as it is the last one.
 */
export function useRenewal(outcome: Outcome | null, ask: () => void, onExpired: () => void) {
  useEffect(() => {
    const next = outcome && nextAskAt(outcome);
    if (!outcome || next === null) return;
    const stopTimer = onceAt(next, ask);
    const stopReturn = onReturn(() => {
      if (asksOnReturn(outcome, Date.now())) ask();
    });
    return () => {
      stopTimer();
      stopReturn();
    };
  }, [outcome, ask]);

  const expiresAt = outcome?.expiresAt ?? null;
  useEffect(() => {
    if (expiresAt === null) return;
    const stopTimer = onceAt(expiresAt, onExpired);
    const stopReturn = onReturn(() => {
      if (Date.now() >= expiresAt) onExpired();
    });
    return () => {
      stopTimer();
      stopReturn();
    };
  }, [expiresAt, onExpired]);
}
