import { API_URL } from '../api/client';
import { useState } from 'react';
import { AdminDashboard } from './AdminDashboard';
import { readBookmarkletPayload } from './bookmarklet';
import { LoginForm } from './LoginForm';
import { readSignInReturn } from './signInReturn';
import { useAdminSession } from './useAdminSession';
import styles from './Admin.module.css';

/** Entry point of the admin area, reached at `#/admin`. Loaded only when visited. */
export default function AdminPage() {
  // Links the bookmark sent, and what came back from Google, arrive in the address; read them
  // once and tidy the address so a reload does not offer them again.
  const [returned] = useState(() => readSignInReturn(window.location.hash));
  const [incoming, setIncoming] = useState(() => {
    const payload = readBookmarkletPayload(window.location.hash);
    if (payload || returned) window.history.replaceState(null, '', '#/admin');
    return payload;
  });
  const { token, problem, isFinishing, signIn, signOut } = useAdminSession(returned);

  if (!API_URL) {
    return (
      <div className={styles.login}>
        <h1 className={styles.heading}>הניהול לא פעיל</h1>
        <p className={styles.muted}>האתר נבנה בלי כתובת API.</p>
      </div>
    );
  }
  // While a code is being traded, an older session in this browser must not flash first.
  return token && !isFinishing ? (
    <AdminDashboard
      token={token}
      onSignOut={signOut}
      incoming={incoming}
      onDismissIncoming={() => setIncoming(null)}
    />
  ) : (
    <LoginForm onSignIn={signIn} problem={problem} isFinishing={isFinishing} />
  );
}
