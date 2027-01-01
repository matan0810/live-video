import { useI18n } from '../i18n/context';
import type { ProviderState } from './useProvider';
import styles from './Sources.module.css';

const isToday = (time: number) => new Date(time).toDateString() === new Date().toDateString();

/** How asking a person's server went: what it gave and until when, or why not. */
export function ProviderStatus({ provider }: { provider: ProviderState }) {
  const { t, language } = useI18n();
  const { status, given } = provider;
  if (status === 'none') return null;
  const clock = new Intl.DateTimeFormat(language, {
    timeStyle: 'short',
    dateStyle: given && !isToday(given.expiresAt) ? 'short' : undefined,
  });
  return (
    <p className={styles.status} role="status" data-state={status}>
      <span>
        {status === 'ready' && given
          ? t.providerGave(Object.keys(given.overrides).length, clock.format(given.expiresAt))
          : t.providerStates[status === 'ready' ? 'expired' : status]}
      </span>
    </p>
  );
}
