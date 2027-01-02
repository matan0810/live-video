import { useCallback, useRef, useState } from 'react';
import { ADMIN_HASH } from '../adminHash';
import { API_URL } from '../api/client';
import { AdminIcon, GearIcon, PersonIcon, SignInIcon, SignOutIcon } from '../components/icons';
import { loadAdminPage } from '../loadAdminPage';
import { useIsAdminOpen } from '../hooks/useAddress';
import { useDismiss } from '../hooks/useDismiss';
import { useI18n } from '../i18n/context';
import { openOver } from '../siteAddress';
import styles from './AccountMenu.module.css';
import { AccountWho } from './AccountWho';
import { useAccount } from './context';
import { SignInDialog } from './SignInDialog';

/**
 * The one button at the end of the header: the first letter of whoever is signed in, or a
 * figure. Its menu is short: who they are, the admin area for an admin, the settings (which the
 * admin area itself has none of), and signing in or out.
 */
export function AccountMenu({ onSettings }: { onSettings?: () => void }) {
  const { t } = useI18n();
  const { account, isFinishing, signOut } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isInAdminArea = useIsAdminOpen();
  useDismiss(
    isOpen,
    rootRef,
    useCallback(() => setIsOpen(false), []),
  );
  const closeAnd = (action: () => void) => () => {
    setIsOpen(false);
    // Where the focus returns to when a window that opened from here closes.
    buttonRef.current?.focus();
    action();
  };
  // Google may give no name.
  const initial = (account && [...account.name][0]?.toUpperCase()) ?? <PersonIcon />;
  const label = account ? t.account : t.menu;

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.avatar}
        aria-label={label}
        aria-expanded={isOpen}
        title={account?.name}
        onClick={() => {
          setIsOpen((current) => !current);
          // Likely the next press: on its way already. One that fails is asked for again then.
          if (account?.isAdmin && !isInAdminArea) loadAdminPage().catch(() => undefined);
        }}
      >
        {initial}
      </button>
      {isOpen && (
        <div className={styles.menu} role="group" aria-label={label}>
          {account && <AccountWho account={account} initial={initial} />}
          {account?.isAdmin && !isInAdminArea && (
            <button
              type="button"
              className={styles.row}
              onClick={closeAnd(() => openOver(ADMIN_HASH))}
            >
              <AdminIcon />
              {t.adminArea}
            </button>
          )}
          {!account && API_URL && (
            <button
              type="button"
              className={styles.row}
              disabled={isFinishing}
              onClick={closeAnd(() => setIsSigningIn(true))}
            >
              <SignInIcon />
              {t.signIn}
            </button>
          )}
          {onSettings && (
            <button type="button" className={styles.row} onClick={closeAnd(onSettings)}>
              <GearIcon />
              {t.settings}
            </button>
          )}
          {account && (
            <button type="button" className={styles.row} onClick={closeAnd(signOut)}>
              <SignOutIcon />
              {t.signOut}
            </button>
          )}
        </div>
      )}
      {!account && <SignInDialog isOpen={isSigningIn} onClose={() => setIsSigningIn(false)} />}
    </div>
  );
}
