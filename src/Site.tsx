import { App } from './App';
import { ListContext } from './channels/listContext';
import { ListStatus } from './components/ListStatus';
import { useCatalog } from './hooks/useCatalog';

/** The site once there is a channel list; until then, that it is loading or did not load. */
export function Site() {
  const { channels, hasFailed, retry } = useCatalog();
  if (!channels) return <ListStatus hasFailed={hasFailed} onRetry={retry} />;
  return (
    <ListContext value={channels}>
      <App />
    </ListContext>
  );
}
