import { useMemo, type ReactNode } from 'react';
import { NO_SOURCES, withLink } from '../../shared/userSources';
import { useAccount } from '../account/context';
import { SourcesContext, type SourcesState } from './context';
import { useProvider } from './useProvider';
import { useSavedSources } from './useSavedSources';

/**
 * The links a signed-in person set for themselves, and those their own server gives: once, for
 * the site and for the admin area over it.
 */
export function SourcesProvider({ children }: { children: ReactNode }) {
  const { account } = useAccount();
  const { saved, hasFailed, reload, change } = useSavedSources(account?.token ?? null);
  const { provider, provided } = useProvider(
    saved?.providerUrl ?? null,
    saved?.providerToken ?? null,
  );
  const isSignedIn = account !== null;

  const value = useMemo<SourcesState>(
    () => ({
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
    [isSignedIn, saved, hasFailed, reload, change, provider, provided],
  );
  return <SourcesContext.Provider value={value}>{children}</SourcesContext.Provider>;
}
