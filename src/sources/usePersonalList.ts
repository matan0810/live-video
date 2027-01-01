import { useMemo, useState } from 'react';
import type { CatalogChannel } from '../channels';
import { useSources } from './context';
import { createMerger } from './mergeSources';

/** The site's channel list with the links of whoever is signed in. */
export function usePersonalList(channels: readonly CatalogChannel[]) {
  const { own, provided } = useSources();
  const [merge] = useState(createMerger);
  return useMemo(() => merge(channels, own, provided), [merge, channels, own, provided]);
}
