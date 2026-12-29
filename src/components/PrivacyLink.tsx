import type { ReactNode } from 'react';
import { useI18n } from '../i18n/context';
import styles from './PrivacyLink.module.css';

interface PrivacyLinkProps {
  /** In place of the quiet look. */
  className?: string;
  /** After the word itself. */
  children?: ReactNode;
}

/**
 * The link to the privacy page (public/privacy.html). In a tab of its own: leaving the site
 * would stop what plays, and lose the minutes it can be rewound by.
 */
export function PrivacyLink({ className = styles.link, children }: PrivacyLinkProps) {
  const { t } = useI18n();
  return (
    <a
      className={className}
      href={`${import.meta.env.BASE_URL}privacy.html`}
      target="_blank"
      rel="noopener"
    >
      {t.privacy}
      {children}
    </a>
  );
}
