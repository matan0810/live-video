import { PrivacyLink } from '../components/PrivacyLink';
import { useI18n } from '../i18n/context';
import { useAccount } from './context';
import { GoogleIcon } from './GoogleIcon';
import styles from './GoogleSignIn.module.css';
import { goToGoogle } from './signIn';

/** The way to Google, why it did not work when it was just tried, and what the site keeps. */
export function GoogleSignIn() {
  const { t } = useI18n();
  const { problem } = useAccount();
  return (
    <>
      <button type="button" className={styles.google} onClick={() => void goToGoogle()}>
        <GoogleIcon />
        {t.signInWithGoogle}
      </button>
      {problem && (
        <p className={styles.problem} role="alert">
          {t.signInProblems[problem]}
        </p>
      )}
      <PrivacyLink />
    </>
  );
}
