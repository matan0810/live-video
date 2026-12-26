import { useCallback, useRef, useState } from 'react';
import { IDLE_YEARS } from '../../shared/limits';
import { ADMIN_HASH } from '../adminHash';
import { AdminIcon, PersonIcon, PrivacyIcon, SignOutIcon, TrashIcon } from '../components/icons';
import { useDismiss } from '../hooks/useDismiss';
import { useI18n } from '../i18n/context';
import type { SignedIn } from './account';
import { AccountCode } from './AccountCode';
import styles from './AccountMenu.module.css';
import { useAccount } from './context';

/**
 * The first letter of whoever is signed in, opening a small menu under it: who they are, the
 * admin area for an admin, privacy, signing out and, last and apart, deleting the account.
 */
export function AccountMenu({ account }: { account: SignedIn }) {
  const { t } = useI18n();
  const { signOut, askToDelete } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLButtonElement>(null);
  useDismiss(
    isOpen,
    rootRef,
    useCallback(() => setIsOpen(false), []),
  );
  // Google may give no name.
  const initial = [...account.name][0]?.toUpperCase() ?? <PersonIcon />;
  const isInAdminArea = window.location.hash.startsWith(ADMIN_HASH);

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={avatarRef}
        type="button"
        className={styles.avatar}
        aria-label={t.account}
        aria-expanded={isOpen}
        title={account.name}
        onClick={() => setIsOpen((current) => !current)}
      >
        {initial}
      </button>
      {isOpen && (
        <div className={styles.menu} role="group" aria-label={t.account}>
          <div className={styles.who}>
            <span className={styles.initial} aria-hidden="true">
              {initial}
            </span>
            <div className={styles.details}>
              <bdi className={styles.name}>{account.name}</bdi>
              <AccountCode code={account.code} />
            </div>
          </div>
          {account.isAdmin && !isInAdminArea && (
            <a className={styles.row} href={ADMIN_HASH}>
              <AdminIcon />
              {t.adminArea}
            </a>
          )}
          <a className={styles.row} href={`${import.meta.env.BASE_URL}privacy.html`}>
            <PrivacyIcon />
            {t.privacy}
          </a>
          <button type="button" className={styles.row} onClick={signOut}>
            <SignOutIcon />
            {t.signOut}
          </button>
          <button
            type="button"
            className={`${styles.row} ${styles.danger}`}
            onClick={() => {
              setIsOpen(false);
              // Where the focus returns to when the window closes.
              avatarRef.current?.focus();
              askToDelete();
            }}
          >
            <TrashIcon />
            {t.deleteAccount}
          </button>
          <p className={styles.note}>{t.accountIdle(IDLE_YEARS)}</p>
        </div>
      )}
    </div>
  );
}
