import type { ReactNode } from 'react';
import { AlertIcon, BackIcon, ListIcon, MoreIcon, PlusIcon } from '../components/icons';
import { MORE_SCREENS, type Screen } from './adminPlace';
import { BackToSite } from './BackToSite';
import { SCREEN_TITLE } from './screenTitle';
import styles from './AdminShell.module.css';

interface AdminNavProps {
  screen: Screen;
  depth: number;
  /** How many channels need something done. */
  urgent: number;
  /** Out of reach while the channels are put in order. */
  isResting: boolean;
  onOpen: (screen: Screen) => void;
}

const TABS: readonly { screen: Screen; icon: ReactNode }[] = [
  { screen: 'attention', icon: <AlertIcon /> },
  { screen: 'channels', icon: <ListIcon /> },
  { screen: 'add', icon: <PlusIcon /> },
];

/** The tabs: at the bottom of a phone, with "more"; at the side of a wide screen, all of them. */
export function AdminNav({ screen, depth, urgent, isResting, onOpen }: AdminNavProps) {
  const isUnderMore = MORE_SCREENS.includes(screen);
  const tab = (id: Screen, className: string | undefined, icon?: ReactNode) => (
    <button
      key={id}
      type="button"
      className={[styles.tab, className].filter(Boolean).join(' ')}
      aria-current={id === screen || (id === 'more' && isUnderMore) ? 'page' : undefined}
      onClick={() => onOpen(id)}
    >
      {icon && <span className={styles.tabIcon}>{icon}</span>}
      {SCREEN_TITLE[id]}
      {id === 'attention' && urgent > 0 && <span className={styles.count}>{urgent}</span>}
    </button>
  );
  return (
    <nav className={styles.nav} aria-label="מסך אדמין" inert={isResting}>
      <BackToSite depth={depth} className={styles.navTitle} text="מסך אדמין">
        <BackIcon />
      </BackToSite>
      {TABS.map(({ screen: id, icon }) => tab(id, undefined, icon))}
      {tab('more', styles.onPhone, <MoreIcon />)}
      {MORE_SCREENS.map((id) => tab(id, styles.onWide))}
    </nav>
  );
}
