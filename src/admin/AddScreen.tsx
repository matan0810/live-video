import type { BookmarkletPayload } from './bookmarklet';
import { BookmarkletPanel } from './BookmarkletPanel';
import { IncomingLinks } from './IncomingLinks';
import { LinkFinder } from './LinkFinder';
import { LinkInput } from './LinkInput';
import { StreamSearch } from './StreamSearch';
import styles from './Admin.module.css';

interface AddScreenProps {
  token: string;
  incoming: BookmarkletPayload | null;
  onDismissIncoming: () => void;
  /** Starts a new channel, with what is known of it, and opens it. */
  onCreate: (url?: string, name?: string) => void;
}

/** Every way to a new channel: a link at hand first, then the ways to find one. */
export function AddScreen({ token, incoming, onDismissIncoming, onCreate }: AddScreenProps) {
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
      <section className={styles.section}>
        <h2 className={styles.subheading}>יש לי קישור</h2>
        <LinkInput label="קישור לשידור" submitLabel="ערוץ חדש" onSubmit={(url) => onCreate(url)} />
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => onCreate()}>
            ערוץ חדש בלי קישור
          </button>
        </div>
      </section>
      <LinkFinder token={token} onCreateChannel={(url) => onCreate(url)} />
      <StreamSearch onCreateChannel={(url) => onCreate(url)} />
      <BookmarkletPanel />
    </div>
  );
}
