import { useState, type FormEvent } from 'react';
import type { SignInProblem } from '../../shared/adminSignIn';
import { ApiError, GOOGLE_SIGN_IN_URL } from '../api/client';
import { GoogleIcon } from './GoogleIcon';
import { SIGN_IN_PROBLEM_TEXT } from './signInReturn';
import styles from './Admin.module.css';

interface LoginFormProps {
  onSignIn: (password: string) => Promise<void>;
  /** Why signing in with Google did not work, when it was just tried. */
  problem: SignInProblem | null;
  /** Back from Google, the session is on its way. */
  isFinishing: boolean;
}

function describeError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) return 'סיסמה שגויה';
  if (error instanceof ApiError && error.status === 429) {
    return 'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה.';
  }
  if (error instanceof ApiError && error.status === 0) {
    return error.message === 'timeout'
      ? 'השרת לא ענה בזמן. נסו שוב, ואם זה חוזר, נסו ברשת אחרת (Wi-Fi או סלולרי).'
      : 'אין חיבור לשרת. בדקו את החיבור ונסו שוב.';
  }
  const code = error instanceof ApiError ? ` (HTTP ${error.status})` : '';
  return `ההתחברות נכשלה${code}. נסו שוב בעוד דקה.`;
}

export function LoginForm({ onSignIn, problem, isFinishing }: LoginFormProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    try {
      await onSignIn(password);
    } catch (caught) {
      setError(describeError(caught));
      setIsSending(false);
    }
  };

  if (isFinishing) {
    return (
      <div className={styles.login} role="status">
        מתחבר…
      </div>
    );
  }
  return (
    <div className={styles.login}>
      <h1 className={styles.heading}>כניסת מנהל</h1>
      <a className={styles.google} href={GOOGLE_SIGN_IN_URL}>
        <GoogleIcon />
        כניסה עם Google
      </a>
      {problem && (
        <p className={styles.error} role="alert">
          {SIGN_IN_PROBLEM_TEXT[problem]}
        </p>
      )}
      <details className={styles.passwordEntry}>
        <summary>כניסה עם סיסמה</summary>
        <form className={styles.passwordForm} onSubmit={(event) => void handleSubmit(event)}>
          <label className={styles.field}>
            <span className={styles.label}>סיסמה</span>
            <input
              className={styles.input}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button type="submit" className={styles.primary} disabled={isSending}>
            {isSending ? 'מתחבר…' : 'כניסה'}
          </button>
        </form>
      </details>
    </div>
  );
}
