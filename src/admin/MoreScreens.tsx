import type { Screen } from './adminPlace';
import { LogPanel } from './LogPanel';
import { MessagePanel } from './MessagePanel';
import { MoreScreen } from './MoreScreen';
import { SystemPanel } from './SystemPanel';
import { UsesPanel } from './UsesPanel';

interface MoreScreensProps {
  screen: Screen;
  token: string;
  onOpen: (screen: Screen) => void;
}

/** "More" and what is under it. Each asks the server as it opens, so it is always up to date. */
export function MoreScreens({ screen, token, onOpen }: MoreScreensProps) {
  switch (screen) {
    case 'more':
      return <MoreScreen token={token} onOpen={onOpen} />;
    case 'message':
      return <MessagePanel token={token} />;
    case 'uses':
      return <UsesPanel token={token} />;
    case 'system':
      return <SystemPanel token={token} />;
    case 'log':
      return <LogPanel token={token} />;
    default:
      return null;
  }
}
