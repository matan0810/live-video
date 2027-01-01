import { App } from './App';
import { ListStatus } from './components/ListStatus';
import { useCatalog } from './hooks/useCatalog';
import { SourcesProvider } from './sources/SourcesProvider';

/** The site once there is a channel list; until then, that it is loading or did not load. */
export function Site() {
  const { channels, hasFailed, retry } = useCatalog();
  if (!channels) return <ListStatus hasFailed={hasFailed} onRetry={retry} />;
  return (
    <SourcesProvider>
      <App catalogChannels={channels} />
    </SourcesProvider>
  );
}
