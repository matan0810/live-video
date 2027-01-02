import type { CatalogChannel } from '../channels';
import { displayName } from '../channels/displayName';
import { useI18n } from '../i18n/context';
import { formatUntil } from './formatUntil';
import type { ProviderState } from './useProvider';
import styles from './Sources.module.css';

/** More than these are only counted. */
const MAX_NAMES = 12;

interface ProviderStatusProps {
  provider: ProviderState;
  channels: readonly CatalogChannel[];
}

/** How asking a person's server went: the channels it gave links to and until when, or why not. */
export function ProviderStatus({ provider, channels }: ProviderStatusProps) {
  const { t, language } = useI18n();
  const { status, given, refresh } = provider;
  if (status === 'none') return null;
  const isHeard = status === 'ready' || status === 'expired';
  const title =
    status === 'loading'
      ? t.providerStates.loading
      : t.providerTitles[isHeard ? status : 'problem'];
  const names = channels
    .filter(({ id }) => given && id in given.overrides)
    .map((channel) => displayName(channel, language));
  const count = given ? Object.keys(given.overrides).length : 0;
  return (
    <section className={styles.server} aria-label={t.provider}>
      <div className={styles.serverTop}>
        <span className={styles.dot} data-state={status} />
        <strong className={styles.serverTitle} role="status">
          {title}
        </strong>
        <button
          type="button"
          className={styles.small}
          disabled={status === 'loading'}
          onClick={refresh}
        >
          {t.providerRefresh}
        </button>
      </div>
      {status !== 'ready' && status !== 'loading' && (
        <p className={styles.note}>{t.providerStates[status]}</p>
      )}
      {names.length > 0 && (
        <ul className={styles.names}>
          {names.slice(0, MAX_NAMES).map((name, index) => (
            <li key={index}>
              <bdi>{name}</bdi>
            </li>
          ))}
          {names.length > MAX_NAMES && <li dir="ltr">+{names.length - MAX_NAMES}</li>}
        </ul>
      )}
      {given && (
        <p className={styles.note}>
          {t.providerGave(count, formatUntil(given.expiresAt, new Date(), language))}
        </p>
      )}
    </section>
  );
}
