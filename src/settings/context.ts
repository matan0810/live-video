import { createContext, useContext } from 'react';
import type { useSettings } from '../hooks/useSettings';

export type SettingsValues = ReturnType<typeof useSettings>;

/** One copy of the settings for the site and the admin area over it, so that they never differ. */
export const SettingsContext = createContext<SettingsValues | null>(null);

export function useSharedSettings() {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error('Outside SettingsContext');
  return settings;
}
