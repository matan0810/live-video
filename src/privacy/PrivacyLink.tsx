import { useState, type ReactNode } from 'react';
import { useI18n } from '../i18n/context';
import { isPlainClick } from '../isPlainClick';
import styles from './Privacy.module.css';
import { PrivacyDialog } from './PrivacyDialog';
import { PRIVACY_PAGE } from './privacyPage';

interface PrivacyLinkProps {
  /** In place of the quiet look. */
  className?: string;
  /** After the word itself. */
  children?: ReactNode;
  /** From the settings: closes them too. The text then has a way back to them. */
  onCloseAll?: () => void;
}

/**
 * The way to the privacy page's text, in a window over what is open. It is a real link too: opened
 * in a new tab, it is the page itself.
 */
export function PrivacyLink({ className = styles.link, children, onCloseAll }: PrivacyLinkProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <a
        className={className}
        href={PRIVACY_PAGE}
        target="_blank"
        rel="noopener"
        aria-haspopup="dialog"
        onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          setIsOpen(true);
        }}
      >
        {t.privacy}
        {children}
      </a>
      <PrivacyDialog
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          onCloseAll?.();
        }}
        onBack={onCloseAll && (() => setIsOpen(false))}
      />
    </>
  );
}
