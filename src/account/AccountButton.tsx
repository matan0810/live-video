import { useState } from 'react';
import { Dialog } from '../components/Dialog';
import { useI18n } from '../i18n/context';
import styles from './AccountButton.module.css';
import { AccountMenu } from './AccountMenu';
import { useAccount } from './context';
import { GoogleSignIn } from './GoogleSignIn';

/** At the end of the header: "Sign in", or the menu of whoever is signed in. */
export function AccountButton() {
  const { t } = useI18n();
  const { account, problem, isFinishing } = useAccount();
  // Back from Google without having signed in: open, saying why where it was started.
  const [isOpen, setIsOpen] = useState(problem !== null);
  const [shownProblem, setShownProblem] = useState(problem);
  if (problem !== shownProblem) {
    setShownProblem(problem);
    setIsOpen(problem !== null);
  }

  if (account) return <AccountMenu account={account} />;
  return (
    <>
      <button
        type="button"
        className={styles.signIn}
        onClick={() => setIsOpen(true)}
        disabled={isFinishing}
      >
        {t.signIn}
      </button>
      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title={t.signIn} isNarrow>
        <GoogleSignIn />
        <a className={styles.privacy} href={`${import.meta.env.BASE_URL}privacy.html`}>
          {t.privacy}
        </a>
      </Dialog>
    </>
  );
}
