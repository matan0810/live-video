import { useEffect, useMemo, useState } from 'react';
import { DirectoryResult } from './DirectoryResult';
import type { DraftChannel } from './drafts';
import { listedStreams } from './listedStreams';
import { fetchDirectory, searchDirectory, type DirectoryStream } from './streamDirectory';
import { useStreamChecks } from './useStreamChecks';
import styles from './Admin.module.css';

interface StreamSearchProps {
  query: string;
  /** The list as it is now, to say what is on it already. */
  drafts: readonly DraftChannel[];
  onCreateChannel: (url: string, name: string) => void;
}

/** Links for a channel by its name, in the public iptv-org directory. */
export function StreamSearch({ query, drafts, onCreateChannel }: StreamSearchProps) {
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
  const listedAs = useMemo(
    () => listedStreams(drafts, typeof matches === 'string' ? [] : matches),
    [drafts, matches],
  );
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
          <DirectoryResult
            key={stream.url}
            stream={stream}
            listed={listedAs(stream)}
            check={results.get(stream.url)}
            onCheck={() => check([stream.url])}
            onCreate={() => onCreateChannel(stream.url, stream.title)}
          />
        ))}
      </ul>
    </section>
  );
}
