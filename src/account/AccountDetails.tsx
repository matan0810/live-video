import { useState } from 'react';
import { ADMIN_HASH } from '../adminHash';
import { useI18n } from '../i18n/context';
import styles from './AccountButton.module.css';
import type { SignedIn } from './account';
import { useAccount } from './context';

interface AccountDetailsProps {
  account: SignedIn;
  /** Signed out, or the account is gone. */
  onLeft: () => void;
}

/** Who is signed in, the admin area for an admin, signing out and deleting the account. */
export function AccountDetails({ account, onLeft }: AccountDetailsProps) {
  const { t } = useI18n();
  const { signOut, deleteAccount } = useAccount();
  const [isAsking, setIsAsking] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function remove() {
    setHasFailed(false);
    try {
      await deleteAccount();
      onLeft();
    } catch {
      setHasFailed(true);
    }
  }

  return (
    <>
      <p className={styles.who}>
        <span>
          <bdi>{account.name}</bdi>
        </span>
        <span className={styles.code}>
          {t.accountCode} <bdi>{account.code}</bdi>
        </span>
      </p>
      {account.isAdmin && (
        <a className={styles.action} href={ADMIN_HASH}>
          {t.adminArea}
        </a>
      )}
      <button
        type="button"
        className={styles.action}
        onClick={() => {
          signOut();
          onLeft();
        }}
      >
        {t.signOut}
      </button>
      {isAsking ? (
        <div className={styles.confirm} role="group" aria-label={t.deleteAccount}>
          <p>{t.deleteAccountAsk}</p>
          <div className={styles.choices}>
            <button type="button" className={styles.action} onClick={() => void remove()}>
              {t.deleteAccountYes}
            </button>
            <button type="button" className={styles.action} onClick={() => setIsAsking(false)}>
              {t.keepAccount}
            </button>
          </div>
          {hasFailed && <p role="alert">{t.deleteAccountFailed}</p>}
        </div>
      ) : (
        <button type="button" className={styles.quiet} onClick={() => setIsAsking(true)}>
          {t.deleteAccount}
        </button>
      )}
    </>
  );
}
