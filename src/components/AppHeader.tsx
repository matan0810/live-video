import { AccountButton } from '../account/AccountButton';
import { useAccount } from '../account/context';
import { ADMIN_HASH } from '../adminHash';
import { API_URL } from '../api/client';
import { useI18n } from '../i18n/context';
import type { ListLayout } from '../listLayout';
import type { ResumeChoice } from '../player/resumeSetting';
import type { Theme } from '../theme';
import { AboutButton } from './AboutButton';
import { SettingsButton } from './SettingsButton';
import styles from './AppHeader.module.css';

interface AppHeaderProps {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  listLayout: ListLayout;
  onListLayout: (layout: ListLayout) => void;
  isBigScreen: boolean;
  onBigScreen: (isBigScreen: boolean) => void;
  resume: ResumeChoice;
  onResume: (resume: ResumeChoice) => void;
}

/** The site's name, the about window, the settings and signing in; for an admin, the admin area. */
export function AppHeader(settings: AppHeaderProps) {
  const { t } = useI18n();
  const { account } = useAccount();
  return (
    <header className={styles.header}>
      <span className={styles.brandDot} aria-hidden="true" />
      <h1 className={styles.brand}>{t.brand}</h1>
      {account?.isAdmin && (
        <a className={styles.admin} href={ADMIN_HASH}>
          {t.adminArea}
        </a>
      )}
      <AboutButton />
      <SettingsButton {...settings} />
      {(API_URL || account) && <AccountButton />}
    </header>
  );
}
