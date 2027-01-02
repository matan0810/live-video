import { useCallback, useRef, useState } from 'react';
import { API_URL } from '../api/client';
import { IconButton } from '../components/IconButton';
import { PersonIcon, SignOutIcon } from '../components/icons';
import { useDismiss } from '../hooks/useDismiss';
import { useI18n } from '../i18n/context';
import styles from './AccountMenu.module.css';
import { AccountWho } from './AccountWho';
import { useAccount } from './context';
import { SignInDialog } from './SignInDialog';

/**
 * The last button of the header: the first letter of whoever is signed in, whose menu says who
 * they are and signs out. For a guest it is a figure, and a press signs in.
 */
export function AccountMenu() {
  const { t } = useI18n();
  const { account, isFinishing, signOut } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useDismiss(
    isOpen,
    rootRef,
    useCallback(() => setIsOpen(false), []),
  );
  if (!account && !API_URL) return null;
  if (!account) {
    return (
      <div className={styles.root}>
        <IconButton label={t.signIn} isDisabled={isFinishing} onClick={() => setIsSigningIn(true)}>
          <PersonIcon />
        </IconButton>
        <SignInDialog isOpen={isSigningIn} onClose={() => setIsSigningIn(false)} />
      </div>
    );
  }
  // Google may give no name.
  const initial = [...account.name][0]?.toUpperCase() ?? <PersonIcon />;

  return (
    <div ref={rootRef} className={styles.root}>
      <button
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
          <AccountWho account={account} initial={initial} />
          <button
            type="button"
            className={styles.row}
            onClick={() => {
              setIsOpen(false);
              setIsSigningIn(false);
              signOut();
            }}
          >
            <SignOutIcon />
            {t.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
