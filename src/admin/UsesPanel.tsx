import { useEffect, useState } from 'react';
import type { Use, UseSums } from '../../shared/usage';
import { fetchUses } from '../api/client';
import styles from './Admin.module.css';

const USE_TEXT: Record<Use, string> = {
  visit: 'פתחו את האתר',
  tv: 'צפו בטלוויזיה',
  radio: 'האזינו לרדיו',
  recording: 'האזינו לתוכנית מוקלטת',
  'multi-view': 'צפו בכמה ערוצים יחד',
  'big-screen': 'השתמשו במסך טלוויזיה',
};
const numberFormat = new Intl.NumberFormat('he-IL');

/** On how many devices the site was used, in sums. */
export function UsesPanel({ token }: { token: string }) {
  const [uses, setUses] = useState<UseSums[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    let isCurrent = true;
    fetchUses(token)
      .then((loaded) => isCurrent && setUses(loaded))
      .catch(() => isCurrent && setHasFailed(true));
    return () => {
      isCurrent = false;
    };
  }, [token]);

  if (hasFailed) return <p className={styles.error}>הנתונים לא נטענו. חזרו לכאן שוב.</p>;
  if (!uses) return <p className={styles.muted}>טוען…</p>;
  return (
    <div className={styles.card}>
      <table className={styles.uses}>
        <thead>
          <tr>
            <th scope="col">מה</th>
            <th scope="col">7 ימים</th>
            <th scope="col">30 יום</th>
          </tr>
        </thead>
        <tbody>
          {uses.map(({ use, week, month }) => (
            <tr key={use}>
              <th scope="row">{USE_TEXT[use]}</th>
              <td>{numberFormat.format(week)}</td>
              <td>{numberFormat.format(month)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.muted}>
        כל מכשיר נספר פעם אחת ביום, ומי שנכנס בשלושה ימים נספר שלוש פעמים. בלי מנהלים, ובלי לדעת מי
        או איזה ערוץ.
      </p>
    </div>
  );
}
