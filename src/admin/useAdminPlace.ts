import { useMemo, useSyncExternalStore } from 'react';
import { onAddressChange } from '../siteAddress';
import { readPlace } from './adminPlace';

// The browser hands out the same object until the next move, as useSyncExternalStore needs.
const historyState = (): unknown => window.history.state;

export function useAdminPlace() {
  const state = useSyncExternalStore(onAddressChange, historyState);
  return useMemo(() => readPlace(state), [state]);
}
