import { IconButton } from '../components/IconButton';
import { RefreshIcon, ServerIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import settings from '../settings/Settings.module.css';
import { useList } from '../channels/listContext';
import { useSources } from './context';
import { ProviderForm } from './ProviderForm';
import { SourceChannel } from './SourceChannel';
import styles from './Sources.module.css';

interface ServerGroupProps {
  address: string;
  /** Its address and key are open to be changed. */
  isOpen: boolean;
  onToggle: () => void;
  onDone: () => void;
}

/** One's own server and, in the same frame, the channels it gives links to. */
export function ServerGroup({ address, isOpen, onToggle, onDone }: ServerGroupProps) {
  const { t } = useI18n();
  const { provider } = useSources();
  const channels = useList();
  const { status, given, refresh } = provider;
  if (status === 'none') return null;
  const isWrong = status !== 'ready' && status !== 'loading';
  return (
    <section className={settings.frame} aria-label={t.provider}>
      <div className={styles.server}>
        <button type="button" className={settings.row} aria-expanded={isOpen} onClick={onToggle}>
          <ServerIcon />
          <span className={settings.name}>
            <bdi className={styles.title}>{new URL(address).host}</bdi>
          </span>
          <span
            className={styles.dot}
            data-state={status}
            role="img"
            aria-label={t.providerStates[status]}
          />
        </button>
        <IconButton label={t.providerRefresh} variant="ghost" onClick={refresh}>
          <RefreshIcon />
        </IconButton>
      </div>
      <div role="status">
        {isWrong && <p className={styles.trouble}>{t.providerStates[status]}</p>}
      </div>
      {isOpen && (
        <div className={styles.fold}>
          <ProviderForm onDone={onDone} />
        </div>
      )}
      <ul className={styles.links}>
        {channels
          .filter(({ id }) => given && id in given.overrides)
          .map((channel) => (
            <li key={channel.id} className={settings.row}>
              <SourceChannel channel={channel} />
            </li>
          ))}
      </ul>
    </section>
  );
}
