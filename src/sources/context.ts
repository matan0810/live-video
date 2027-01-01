import { createContext, useContext } from 'react';
import type { Overrides, UserSources } from '../../shared/userSources';
import type { CatalogChannel } from '../channels';
import type { ProviderState } from './useProvider';

export interface SourcesState {
  /** The site's channel list, without the person's links; never empty. */
  channels: readonly CatalogChannel[];
  /** Nobody else can set any: what is set is kept in the account. */
  isSignedIn: boolean;
  /** What the person set; null until it is known. */
  saved: UserSources | null;
  /** It could not be read from the server. */
  hasFailed: boolean;
  reload: () => void;
  /** Saves a link of their own for a channel, or with null takes it off. */
  saveLink: (channelId: string, url: string | null) => Promise<void>;
  /** Saves their server, or with null takes it off. */
  saveProvider: (server: { url: string; token: string } | null) => Promise<void>;
  provider: ProviderState;
  /** The links of their own, and those of their server now. */
  own: Overrides;
  provided: Overrides;
}

export const SourcesContext = createContext<SourcesState | null>(null);

export function useSources() {
  const sources = useContext(SourcesContext);
  if (!sources) throw new Error('Outside SourcesProvider');
  return sources;
}
