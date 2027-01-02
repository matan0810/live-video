import { useEffect, useState } from 'react';
import { CheckBadge } from './CheckBadge';
import { fetchDirectory, searchDirectory, type DirectoryStream } from './streamDirectory';
import { useStreamChecks } from './useStreamChecks';
import styles from './Admin.module.css';

interface StreamSearchProps {
  query: string;
  onCreateChannel: (url: string, name: string) => void;
}

/** Links for a channel by its name, in the public iptv-org directory. */
export function StreamSearch({ query, onCreateChannel }: StreamSearchProps) {
  const [matches, setMatches] = useState<DirectoryStream[] | 'loading' | 'failed'>('loading');
  const { results, check } = useStreamChecks();

  useEffect(() => {
    let isCurrent = true;
    fetchDirectory()
      .then((streams) => isCurrent && setMatches(searchDirectory(streams, query)))
      .catch(() => isCurrent && setMatches('failed'));
    return () => {
      isCurrent = false;
    };
  }, [query]);
  const found = typeof matches === 'string' ? [] : matches;

  return (
    <section className={styles.section}>
      <h2 className={styles.subheading}>
        תוצאות עבור <bdi>{query}</bdi>
      </h2>
      {matches === 'loading' && (
        <p className={styles.muted} role="status">
          מחפש במאגר הקהילתי iptv-org…
        </p>
      )}
      {matches === 'failed' && (
        <p className={styles.error} role="alert">
          לא הצלחתי לטעון את המאגר.
        </p>
      )}
      {typeof matches !== 'string' && found.length === 0 && (
        <p className={styles.muted}>לא נמצאו קישורים. השמות במאגר הם באנגלית, למשל Kan 11.</p>
      )}

      <ul className={styles.list}>
        {found.map((stream) => (
          <li key={stream.url} className={styles.card}>
            <div className={styles.reportTitle} dir="ltr">
              <strong>{stream.title || stream.channel}</strong>
              <span className={styles.muted}>
                {[stream.channel, stream.quality].filter(Boolean).join(' · ')}
              </span>
            </div>
            <p className={styles.url} dir="ltr">
              {stream.url} <CheckBadge state={results.get(stream.url)} />
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => check([stream.url])}
              >
                בדיקה
              </button>
              <button
                type="button"
                className={styles.secondary}
                onClick={() =>
                  void navigator.clipboard.writeText(stream.url).catch(() => undefined)
                }
              >
                העתקה
              </button>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => onCreateChannel(stream.url, stream.title)}
              >
                ערוץ חדש מהקישור
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
