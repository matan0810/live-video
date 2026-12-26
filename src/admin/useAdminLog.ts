import { useCallback, useState } from 'react';
import type { AdminLogEntry } from '../../shared/adminLog';
import { fetchAdminLog } from '../api/client';

/** The admin log, null until loaded. Each `load` asks again, so it shows the latest save. */
export function useAdminLog(token: string) {
  const [log, setLog] = useState<AdminLogEntry[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(() => {
    fetchAdminLog(token)
      .then((loaded) => {
        setLog(loaded);
        setHasFailed(false);
      })
      .catch(() => setHasFailed(true));
  }, [token]);

  return { log, hasFailed, load };
}
