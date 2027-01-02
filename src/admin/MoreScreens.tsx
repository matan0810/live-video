import type { Screen } from './adminPlace';
import { LogPanel } from './LogPanel';
import { MessagePanel } from './MessagePanel';
import { MoreScreen } from './MoreScreen';
import { SystemPanel } from './SystemPanel';
import type { MoreLines } from './useMoreLines';
import { UsesPanel } from './UsesPanel';

interface MoreScreensProps {
  screen: Screen;
  token: string;
  lines: MoreLines;
  onOpen: (screen: Screen) => void;
}

/** "More" and what is under it. Each asks the server as it opens, so it is always up to date. */
export function MoreScreens({ screen, token, lines, onOpen }: MoreScreensProps) {
  switch (screen) {
    case 'more':
      return <MoreScreen lines={lines} onOpen={onOpen} />;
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
