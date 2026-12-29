import type { ReactNode } from 'react';
import styles from './Settings.module.css';

/** A few settings that belong together, in one frame under their name. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.group}>
      <h3 className={styles.groupTitle}>{title}</h3>
      <div className={styles.frame}>{children}</div>
    </section>
  );
}
