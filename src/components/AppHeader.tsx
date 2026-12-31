import { useState } from 'react';
import { AccountMenu } from '../account/AccountMenu';
import { useI18n } from '../i18n/context';
import { SettingsDialog, type SettingsValues } from '../settings/SettingsDialog';
import { AboutDialog } from './AboutDialog';
import styles from './AppHeader.module.css';

/** The site's name and one button, whose menu leads to everything that is not watching. */
export function AppHeader({ settings }: { settings: SettingsValues }) {
  const { t } = useI18n();
  const [isInSettings, setIsInSettings] = useState(false);
  return (
    <header className={styles.header}>
      <span className={styles.brandDot} aria-hidden="true" />
      <h1 className={styles.brand}>{t.brand}</h1>
      <AccountMenu onSettings={() => setIsInSettings(true)} />
      <SettingsDialog
        isOpen={isInSettings}
        onClose={() => setIsInSettings(false)}
        settings={settings}
      />
      {/* Over the settings when opened from them, with a way back. */}
      <AboutDialog onCloseSettings={isInSettings ? () => setIsInSettings(false) : undefined} />
    </header>
  );
}
