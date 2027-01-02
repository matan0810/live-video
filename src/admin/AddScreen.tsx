import { useState } from 'react';
import { PlusIcon } from '../components/icons';
import type { AddEntry } from './addEntry';
import { AddForm } from './AddForm';
import type { BookmarkletPayload } from './bookmarklet';
import { BookmarkletPanel } from './BookmarkletPanel';
import type { DraftChannel } from './drafts';
import { IncomingLinks } from './IncomingLinks';
import { LinkFinder } from './LinkFinder';
import { PastedNote } from './PastedNote';
import { newChannels, type PastedResult } from './pastedChannels';
import { StreamSearch } from './StreamSearch';
import styles from './Admin.module.css';
import rows from './ChannelRow.module.css';

interface AddScreenProps {
  token: string;
  drafts: readonly DraftChannel[];
  incoming: BookmarkletPayload | null;
  onDismissIncoming: () => void;
  /** Starts a new channel, with what is known of it, and opens it. */
  onCreate: (url?: string, name?: string) => void;
  /** Adds whole channels to the list, to be saved with the other changes. */
  onAdd: (added: readonly DraftChannel[]) => void;
}

/** A new channel from whatever there is: a link, a page or a name, all in one field. */
export function AddScreen({
  token,
  drafts,
  incoming,
  onDismissIncoming,
  onCreate,
  onAdd,
}: AddScreenProps) {
  /** What is being looked for, numbered so that asking again looks again. */
  const [search, setSearch] = useState<{ entry: AddEntry; count: number } | null>(null);
  const [pasted, setPasted] = useState<PastedResult | null>(null);
  const handleEntry = (entry: AddEntry) => {
    setPasted(null);
    if (entry.kind === 'channels') {
      setSearch(null);
      const result = newChannels(drafts, entry.channels);
      setPasted(result);
      if (result.added.length > 0) onAdd(result.added);
      return;
    }
    if (entry.kind === 'stream') {
      setSearch(null);
      onCreate(entry.url);
    } else setSearch({ entry, count: (search?.count ?? 0) + 1 });
  };
  return (
    <div className={styles.sections}>
      {incoming && (
        <IncomingLinks
          payload={incoming}
          onDismiss={onDismissIncoming}
          onCreateChannel={(url, name) => {
            onDismissIncoming();
            onCreate(url, name);
          }}
        />
      )}
      <AddForm onEntry={handleEntry} />
      {pasted && <PastedNote {...pasted} />}
      {search?.entry.kind === 'page' && (
        <LinkFinder
          key={search.count}
          token={token}
          pageUrl={search.entry.url}
          onCreateChannel={(url) => onCreate(url)}
        />
      )}
      {search?.entry.kind === 'name' && (
        <StreamSearch
          key={search.count}
          query={search.entry.name}
          drafts={drafts}
          onCreateChannel={(url, name) => onCreate(url, name)}
        />
      )}
      <section className={styles.section}>
        <h2 className={styles.smallHeading}>דרכים אחרות</h2>
        <div className={rows.list}>
          <button type="button" className={rows.row} onClick={() => onCreate()}>
            <PlusIcon />
            <span className={rows.text}>
              <span className={rows.name}>ערוץ בלי קישור</span>
              <span className={rows.meta}>לא יוצג לצופים עד שיהיה לו קישור</span>
            </span>
          </button>
        </div>
        <BookmarkletPanel />
      </section>
    </div>
  );
}
