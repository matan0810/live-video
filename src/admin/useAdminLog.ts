import { useEffect, useState } from 'react';
import type { AdminLogEntry } from '../../shared/adminLog';
import { fetchAdminLog } from '../api/client';

/** The admin log, null until loaded. */
export function useAdminLog(token: string) {
  const [log, setLog] = useState<AdminLogEntry[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    fetchAdminLog(token)
      .then((loaded) => isCurrent && setLog(loaded))
      .catch(() => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [token]);

  return { log, hasFailed };
}
