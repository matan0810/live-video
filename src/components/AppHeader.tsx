import { ADMIN_HASH } from '../adminSession';
import { useIsAdmin } from '../hooks/useIsAdmin';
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

/** The site's name, the about window and the settings; for a signed-in admin, the admin area. */
export function AppHeader(settings: AppHeaderProps) {
  const { t } = useI18n();
  const isAdmin = useIsAdmin();
  return (
    <header className={styles.header}>
      <span className={styles.brandDot} aria-hidden="true" />
      <h1 className={styles.brand}>{t.brand}</h1>
      {isAdmin && (
        <a className={styles.admin} href={ADMIN_HASH}>
          {t.adminArea}
        </a>
      )}
      <AboutButton />
      <SettingsButton {...settings} />
    </header>
  );
}
