import type { ReactNode } from 'react';
import { AccountMenu } from '../account/AccountMenu';
import { BackIcon } from '../components/icons';
import { MORE_SCREENS, stepBack, type AdminPlace, type Screen } from './adminPlace';
import { BackToSite } from './BackToSite';
import { SCREEN_TITLE } from './screenTitle';
import buttons from './Admin.module.css';
import styles from './AdminShell.module.css';

interface AdminHeaderProps {
  screen: Screen;
  place: AdminPlace;
  /** What the screen as a whole can do. */
  children?: ReactNode;
}

/** The screen's name, what it can do, and on a phone the way back: to "more", or to the site. */
export function AdminHeader({ screen, place, children }: AdminHeaderProps) {
  const isUnderMore = MORE_SCREENS.includes(screen);
  if (screen === 'order') {
    // One way out, so that nothing is opened from the middle of it.
    return (
      <header className={styles.header}>
        <h1 className={styles.title}>{SCREEN_TITLE[screen]}</h1>
        <button type="button" className={buttons.secondary} onClick={() => stepBack(place)}>
          סיום
        </button>
      </header>
    );
  }
  return (
    <header className={styles.header}>
      {isUnderMore ? (
        <button
          type="button"
          className={`${styles.back} ${styles.onPhone}`}
          aria-label="חזרה"
          onClick={() => stepBack(place)}
        >
          <BackIcon />
        </button>
      ) : (
        <BackToSite depth={place.depth} className={`${styles.back} ${styles.onPhone}`}>
          <BackIcon />
        </BackToSite>
      )}
      <h1 className={styles.title}>{SCREEN_TITLE[screen]}</h1>
      {children}
      <AccountMenu />
    </header>
  );
}
