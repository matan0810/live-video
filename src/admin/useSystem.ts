import { useEffect, useState } from 'react';
import type { SystemStatus } from '../../shared/system';
import { fetchSystem } from '../api/client';

/** How the server is doing: undefined while asking, null when it did not say. */
export function useSystem(token: string) {
  const [system, setSystem] = useState<SystemStatus | null>();

  useEffect(() => {
    let isCurrent = true;
    fetchSystem(token)
      .catch(() => null)
      .then((loaded) => {
        if (isCurrent) setSystem(loaded);
      });
    return () => {
      isCurrent = false;
    };
  }, [token]);

  return system;
}
