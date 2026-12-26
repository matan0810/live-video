import { useI18n } from '../i18n/context';
import styles from './PrivacyLink.module.css';

interface PrivacyLinkProps {
  /** Where leaving the page would lose something, such as a report half written. */
  opensNewTab?: boolean;
}

/** The quiet link to the privacy page (public/privacy.html). */
export function PrivacyLink({ opensNewTab = false }: PrivacyLinkProps) {
  const { t } = useI18n();
  return (
    <a
      className={styles.link}
      href={`${import.meta.env.BASE_URL}privacy.html`}
      target={opensNewTab ? '_blank' : undefined}
      rel={opensNewTab ? 'noopener' : undefined}
    >
      {t.privacy}
    </a>
  );
}
