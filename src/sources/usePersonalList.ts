import { useMemo, useState } from 'react';
import { useList } from '../channels/listContext';
import { useSources } from './context';
import { createMerger } from './mergeSources';

/** The site's channel list with the links of whoever is signed in. */
export function usePersonalList() {
  const { own, provided } = useSources();
  const channels = useList();
  const [merge] = useState(createMerger);
  return useMemo(() => merge(channels, own, provided), [merge, channels, own, provided]);
}
