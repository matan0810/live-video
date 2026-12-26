import { IconButton } from '../components/IconButton';
import { CloseIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { useSiteMessage } from './useSiteMessage';
import styles from './SiteMessageBar.module.css';

/** What the admin tells every viewer, above the player until it ends or is closed. */
export function SiteMessageBar() {
  const { t, language } = useI18n();
  const { message, close } = useSiteMessage();
  if (!message) return null;
  const english = language === 'he' ? null : message.en;
  return (
    <aside className={styles.bar} aria-label={t.siteMessage}>
      <p className={styles.text} lang={english ? 'en' : 'he'} dir="auto">
        {english ?? message.he}
      </p>
      <IconButton label={t.close} onClick={close} variant="ghost">
        <CloseIcon />
      </IconButton>
    </aside>
  );
}
