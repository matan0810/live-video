import { useMemo, type ReactNode } from 'react';
import { NO_SOURCES, withLink } from '../../shared/userSources';
import { useAccount } from '../account/context';
import type { CatalogChannel } from '../channels';
import { SourcesContext, type SourcesState } from './context';
import { useProvider } from './useProvider';
import { useSavedSources } from './useSavedSources';

interface SourcesProviderProps {
  /** The site's channel list; never empty. */
  channels: readonly CatalogChannel[];
  children: ReactNode;
}

/** The links a signed-in person set for themselves, and those their own server gives. */
export function SourcesProvider({ channels, children }: SourcesProviderProps) {
  const { account } = useAccount();
  const { saved, hasFailed, reload, change } = useSavedSources(account?.token ?? null);
  const { provider, provided } = useProvider(
    saved?.providerUrl ?? null,
    saved?.providerToken ?? null,
  );
  const isSignedIn = account !== null;

  const value = useMemo<SourcesState>(
    () => ({
      channels,
      isSignedIn,
      saved,
      hasFailed,
      reload,
      saveLink: (channelId, url) =>
        change((sources) => ({
          ...sources,
          overrides: withLink(sources.overrides, channelId, url),
        })),
      saveProvider: (server) =>
        change((sources) => ({
          ...sources,
          providerUrl: server?.url ?? null,
          providerToken: server?.token ?? null,
        })),
      provider,
      own: saved?.overrides ?? NO_SOURCES.overrides,
      provided,
    }),
    [channels, isSignedIn, saved, hasFailed, reload, change, provider, provided],
  );
  return <SourcesContext.Provider value={value}>{children}</SourcesContext.Provider>;
}
