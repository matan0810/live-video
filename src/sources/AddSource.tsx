import { LinkIcon, ServerIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import styles from './Sources.module.css';

interface AddSourceProps {
  onLink: () => void;
  onServer: () => void;
}

/** What to add: a link to one channel, or a server that gives links. */
export function AddSource({ onLink, onServer }: AddSourceProps) {
  const { t } = useI18n();
  return (
    <div className={styles.kinds}>
      <button type="button" className={styles.kind} onClick={onLink}>
        <LinkIcon />
        {t.ownLinkPick}
      </button>
      <button type="button" className={styles.kind} onClick={onServer}>
        <ServerIcon />
        {t.provider}
      </button>
    </div>
  );
}
