import { useSyncExternalStore } from 'react';
import { isAboutOpen, isAdminOpen, onAddressChange } from '../siteAddress';

/** Whether the about window is open, which is what the address says. */
export const useIsAboutOpen = () => useSyncExternalStore(onAddressChange, isAboutOpen);

/** Whether the admin area is open; the site may go on playing under it (Root.tsx). */
export const useIsAdminOpen = () => useSyncExternalStore(onAddressChange, isAdminOpen);
