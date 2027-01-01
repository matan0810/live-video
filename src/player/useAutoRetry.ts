import { useEffect } from 'react';
import type { PlayerStatus } from './playerStatus';

/** Loads a channel that failed again after `delayMs` (recovery.ts); null when that cannot help. */
export function useAutoRetry(status: PlayerStatus, reload: () => void, delayMs: number | null) {
  useEffect(() => {
    if (status !== 'error' || delayMs === null) return;
    const timeout = setTimeout(reload, delayMs);
    return () => clearTimeout(timeout);
  }, [status, reload, delayMs]);
}
