import { useEffect } from 'react';
import type { PlayerStatus } from './playerStatus';

const AUTO_RETRY_DELAY_MS = 15_000;

/** Loads a channel that failed again every little while, for as long as that may help. */
export function useAutoRetry(status: PlayerStatus, reload: () => void, canHelp: boolean) {
  useEffect(() => {
    if (status !== 'error' || !canHelp) return;
    const timeout = setTimeout(reload, AUTO_RETRY_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [status, reload, canHelp]);
}
