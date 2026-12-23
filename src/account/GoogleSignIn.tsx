import { GOOGLE_SIGN_IN_URL } from '../api/client';
import { useI18n } from '../i18n/context';
import { useAccount } from './context';
import { GoogleIcon } from './GoogleIcon';
import styles from './GoogleSignIn.module.css';
import { rememberPlace } from './signInReturn';

/** The way to Google and, when it was just tried and did not work, why. */
export function GoogleSignIn() {
  const { t } = useI18n();
  const { problem } = useAccount();
  return (
    <>
      <a className={styles.google} href={GOOGLE_SIGN_IN_URL} onClick={rememberPlace}>
        <GoogleIcon />
        {t.signInWithGoogle}
      </a>
      {problem && (
        <p className={styles.problem} role="alert">
          {t.signInProblems[problem]}
        </p>
      )}
    </>
  );
}
