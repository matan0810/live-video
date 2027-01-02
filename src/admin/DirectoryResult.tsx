import { CheckBadge } from './CheckBadge';
import { countryName } from './countryName';
import type { Listed } from './listedStreams';
import { countryOf, type DirectoryLimit, type DirectoryStream } from './streamDirectory';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';

const LISTED_LABELS = { link: 'הקישור כבר ברשימה', channel: 'הערוץ כבר ברשימה' };
const LIMIT_LABELS: Record<DirectoryLimit, string> = {
  'geo-blocked': 'חסום אזורית',
  'not-24-7': 'לא משדר 24/7',
};

interface DirectoryResultProps {
  stream: DirectoryStream;
  listed: Listed;
  check: StreamCheckState | undefined;
  onCheck: () => void;
  onCreate: () => void;
}

/** One stream of the directory, with what is known of it before it is even checked. */
export function DirectoryResult({
  stream,
  listed,
  check,
  onCheck,
  onCreate,
}: DirectoryResultProps) {
  const country = countryOf(stream.channel);
  return (
    <li className={styles.card}>
      <div className={styles.reportTitle}>
        <strong>
          <bdi>{stream.title || stream.channel}</bdi>
        </strong>
        <span className={styles.muted}>
          {[country && countryName(country), stream.quality].filter(Boolean).join(' · ')}
        </span>
        <CheckBadge state={check} />
      </div>
      {(listed || stream.limits.length > 0) && (
        <div className={styles.actions}>
          {listed && <span className={styles.tag}>{LISTED_LABELS[listed]}</span>}
          {stream.limits.map((limit) => (
            <span key={limit} className={styles.tag}>
              {LIMIT_LABELS[limit]}
            </span>
          ))}
        </div>
      )}
      <p className={styles.url} dir="ltr">
        {stream.url}
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={onCheck}>
          בדיקה
        </button>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => void navigator.clipboard.writeText(stream.url).catch(() => undefined)}
        >
          העתקה
        </button>
        <button type="button" className={styles.secondary} onClick={onCreate}>
          ערוץ חדש מהקישור
        </button>
      </div>
    </li>
  );
}
