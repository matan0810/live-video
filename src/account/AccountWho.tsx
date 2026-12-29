import type { ReactNode } from 'react';
import type { SignedIn } from './account';
import { AccountCode } from './AccountCode';
import styles from './AccountMenu.module.css';

/** At the top of the account's menu: whose it is. */
export function AccountWho({ account, initial }: { account: SignedIn; initial: ReactNode }) {
  return (
    <div className={styles.who}>
      <span className={styles.initial} aria-hidden="true">
        {initial}
      </span>
      <div className={styles.details}>
        <bdi className={styles.name}>{account.name}</bdi>
        <AccountCode code={account.code} />
      </div>
    </div>
  );
}
