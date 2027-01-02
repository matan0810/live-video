import { useState } from 'react';
import { AccountMenu } from '../account/AccountMenu';
import { AdminButton } from '../account/AdminButton';
import { useAccount } from '../account/context';
import { useI18n } from '../i18n/context';
import { SettingsDialog, type SettingsValues } from '../settings/SettingsDialog';
import { AboutDialog } from './AboutDialog';
import { IconButton } from './IconButton';
import { GearIcon } from './icons';
import styles from './AppHeader.module.css';

/** The site's name, and a button for each thing that is not watching: admin, settings, account. */
export function AppHeader({ settings }: { settings: SettingsValues }) {
  const { t } = useI18n();
  const { account } = useAccount();
  const [isInSettings, setIsInSettings] = useState(false);
  return (
    <header className={styles.header}>
      <span className={styles.brandDot} aria-hidden="true" />
      <h1 className={styles.brand}>{t.brand}</h1>
      {account?.isAdmin && <AdminButton />}
      <IconButton label={t.settings} onClick={() => setIsInSettings(true)}>
        <GearIcon />
      </IconButton>
      <AccountMenu />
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
