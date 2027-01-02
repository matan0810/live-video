import { createContext, useContext } from 'react';
import type { CatalogChannel } from './index';

/** The site's channel list, without anybody's own links; never empty. */
export const ListContext = createContext<readonly CatalogChannel[] | null>(null);

export function useList() {
  const channels = useContext(ListContext);
  if (!channels) throw new Error('Outside ListContext');
  return channels;
}
