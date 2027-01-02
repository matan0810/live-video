import { useState } from 'react';
import { AccountMenu } from '../account/AccountMenu';
import { IconButton } from '../components/IconButton';
import { BackIcon, GearIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { SettingsDialog } from '../settings/SettingsDialog';
import { MORE_SCREENS, stepBack, type AdminPlace, type Screen } from './adminPlace';
import { BackToSite } from './BackToSite';
import { SCREEN_TITLE } from './screenTitle';
import buttons from './Admin.module.css';
import site from '../components/AppHeader.module.css';
import styles from './AdminShell.module.css';

interface AdminHeaderProps {
  screen: Screen;
  place: AdminPlace;
}

/**
 * The site's own header, with the way back and where one is in place of the site's name. On a
 * phone a screen under "more" has its name there, and leads back to "more".
 */
export function AdminHeader({ screen, place }: AdminHeaderProps) {
  const { t } = useI18n();
  const [isInSettings, setIsInSettings] = useState(false);
  if (screen === 'order') {
    // One way out, so that nothing is opened from the middle of it.
    return (
      <header className={`${site.header} ${styles.top}`}>
        <h1 className={site.brand}>{SCREEN_TITLE[screen]}</h1>
        <button type="button" className={buttons.secondary} onClick={() => stepBack(place)}>
          סיום
        </button>
      </header>
    );
  }
  const isUnderMore = MORE_SCREENS.includes(screen);
  return (
    <header className={`${site.header} ${styles.top}`}>
      {isUnderMore && (
        <button
          type="button"
          className={`${styles.back} ${styles.onPhone}`}
          aria-label="חזרה"
          onClick={() => stepBack(place)}
        >
          <BackIcon />
        </button>
      )}
      <BackToSite
        depth={place.depth}
        className={`${styles.back} ${isUnderMore ? styles.onWide : ''}`}
      >
        <BackIcon />
      </BackToSite>
      <h1 className={site.brand}>
        <span className={isUnderMore ? styles.onWide : undefined}>אדמין</span>
        <span className={isUnderMore ? styles.onPhone : styles.said}> {SCREEN_TITLE[screen]}</span>
      </h1>
      <IconButton label={t.settings} onClick={() => setIsInSettings(true)}>
        <GearIcon />
      </IconButton>
      <AccountMenu />
      <SettingsDialog isOpen={isInSettings} onClose={() => setIsInSettings(false)} />
    </header>
  );
}
