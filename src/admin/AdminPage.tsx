import { useEffect, useState } from 'react';
import { useAccount } from '../account/context';
import { GoogleSignIn } from '../account/GoogleSignIn';
import { ADMIN_HASH } from '../adminHash';
import { API_URL } from '../api/client';
import { AdminDashboard } from './AdminDashboard';
import { BackToSite } from './BackToSite';
import { readBookmarkletPayload } from './bookmarklet';
import { readUnsavedDrafts } from './unsavedDrafts';
import styles from './Admin.module.css';

/** Entry point of the admin area, reached at `#/admin`. Loaded only when visited. */
export default function AdminPage() {
  const { account, isFinishing, signOut } = useAccount();
  // Links the bookmark sent arrive in the address. They stay there until someone is signed in,
  // so they survive the way to Google; then a reload does not offer them again.
  const [incoming, setIncoming] = useState(() => readBookmarkletPayload(window.location.hash));
  const isSignedIn = account !== null;
  useEffect(() => {
    if (isSignedIn) window.history.replaceState(window.history.state, '', ADMIN_HASH);
  }, [isSignedIn]);

  if (account?.isAdmin) {
    return (
      <AdminDashboard
        token={account.token}
        onSignOut={signOut}
        incoming={incoming}
        onDismissIncoming={() => setIncoming(null)}
      />
    );
  }
  if (!API_URL) {
    return (
      <main className={styles.login}>
        <h1 className={styles.heading}>מסך האדמין לא פעיל</h1>
        <p className={styles.muted}>האתר נבנה בלי כתובת API.</p>
      </main>
    );
  }
  if (isFinishing) {
    return (
      <main className={styles.login}>
        <p role="status">מתחבר…</p>
      </main>
    );
  }
  return (
    <main className={styles.login}>
      <h1 className={styles.heading}>מסך אדמין</h1>
      {account && (
        <p className={styles.error} role="alert">
          החשבון הזה לא מוגדר כמנהל. הקוד שלו: <bdi className={styles.nowrap}>{account.code}</bdi>
        </p>
      )}
      {!account && readUnsavedDrafts() && (
        <p className={styles.muted}>השינויים שלא נשמרו מחכים כאן, ויחזרו אחרי הכניסה.</p>
      )}
      <GoogleSignIn />
      <BackToSite className={styles.muted} />
    </main>
  );
}
