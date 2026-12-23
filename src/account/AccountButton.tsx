import { useEffect, useRef } from 'react';
import { ADMIN_HASH } from '../adminHash';
import dialogStyles from '../components/AboutButton.module.css';
import { useI18n } from '../i18n/context';
import styles from './AccountButton.module.css';
import { useAccount } from './context';
import { GoogleSignIn } from './GoogleSignIn';

/**
 * In the header: "Sign in", or the first letter of whoever is signed in. Opens a small window
 * to sign in with Google, or to sign out; an admin is also offered the admin area.
 */
export function AccountButton() {
  const { t } = useI18n();
  const { account, problem, isFinishing, signOut } = useAccount();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  // Back from Google without having signed in: say why, where it was started.
  useEffect(() => {
    if (problem && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [problem]);

  return (
    <>
      {account ? (
        <button
          type="button"
          className={styles.avatar}
          aria-label={t.account}
          title={account.email}
          onClick={open}
        >
          {account.email.charAt(0).toUpperCase()}
        </button>
      ) : (
        <button type="button" className={styles.signIn} onClick={open} disabled={isFinishing}>
          {t.signIn}
        </button>
      )}
      <dialog
        ref={dialogRef}
        className={`${dialogStyles.dialog} ${styles.dialog}`}
        aria-labelledby="account-title"
        // A click on the shade around the window closes it.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className={dialogStyles.body}>
          <h2 id="account-title" className={dialogStyles.title}>
            {account ? t.account : t.signIn}
          </h2>
          {account ? (
            <>
              <bdi className={styles.email}>{account.email}</bdi>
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
                  close();
                }}
              >
                {t.signOut}
              </button>
            </>
          ) : (
            <GoogleSignIn />
          )}
          <div className={dialogStyles.footer}>
            <a className={styles.privacy} href={`${import.meta.env.BASE_URL}privacy.html`}>
              {t.privacy}
            </a>
            <button type="button" className={dialogStyles.close} onClick={close}>
              {t.close}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
