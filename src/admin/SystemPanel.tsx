import { databaseText, failuresText, versionText } from './systemText';
import { useSystem } from './useSystem';
import styles from './Admin.module.css';

/** What runs and since when, how full the database is, and whether the server failed. */
export function SystemPanel({ token }: { token: string }) {
  const system = useSystem(token);
  const facts = [
    ['גרסת האתר', versionText(__APP_VERSION__, __BUILT_AT__)],
    ...(system
      ? [
          ['גרסת השרת', versionText(system.version, system.deployedAt)],
          ['מסד הנתונים', databaseText(system.databaseBytes)],
          ['תקלות בשרת', failuresText(system)],
        ]
      : []),
  ];

  return (
    <div className={styles.card}>
      <dl className={styles.facts}>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {system === undefined && <p className={styles.muted}>טוען…</p>}
      {system === null && <p className={styles.error}>מצב השרת לא נטען.</p>}
    </div>
  );
}
