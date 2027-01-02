import { useState } from 'react';
import { PlusIcon } from '../components/icons';
import { linkStates, type DailyCheck } from './channelHealth';
import { ChannelLink } from './ChannelLink';
import { withoutSource, withPrimarySource, withSource, type DraftChannel } from './drafts';
import { LinkInput } from './LinkInput';
import { NoLinkMark } from './NoLinkMark';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';
import layout from './ChannelEditor.module.css';

interface ChannelLinksProps {
  draft: DraftChannel;
  daily: DailyCheck;
  checks: ReadonlyMap<string, StreamCheckState>;
  /** Opened to replace the first link: its field is ready for the new one. */
  startsReplacing: boolean;
  onChange: (draft: DraftChannel) => void;
  onCheck: (urls: readonly string[]) => void;
}

/** The channel's links, one card each, in the order viewers' players try them. */
export function ChannelLinks({
  draft,
  daily,
  checks,
  startsReplacing,
  onChange,
  onCheck,
}: ChannelLinksProps) {
  const links = linkStates(draft, daily, checks);
  const [replacing, setReplacing] = useState(startsReplacing ? (links[0]?.url ?? null) : null);
  // One at a time: two would be heard together.
  const [playing, setPlaying] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const isEmpty = links.length === 0;

  /** A new link is checked at once: that is the next thing anyone would do. */
  const put = (url: string, old: string | null) => {
    onChange(withSource(draft, url, old));
    onCheck([url]);
    setReplacing(null);
    setIsAdding(false);
  };

  return (
    <section className={styles.section}>
      <h2 className={styles.smallHeading}>קישורים</h2>
      {isEmpty && draft.id && <NoLinkMark channelId={draft.id} />}
      <ul className={styles.list}>
        {links.map((link, index) => (
          <ChannelLink
            key={link.url}
            link={link}
            index={index}
            isReplacing={replacing === link.url}
            isPlaying={playing === link.url}
            onReplacing={(isReplacing) => setReplacing(isReplacing ? link.url : null)}
            onPlaying={(isPlaying) => setPlaying(isPlaying ? link.url : null)}
            onReplace={(url) => put(url, link.url)}
            onMakePrimary={() => onChange(withPrimarySource(draft, link.url))}
            onCheck={() => onCheck([link.url])}
            onRemove={() => onChange(withoutSource(draft, link.url))}
          />
        ))}
      </ul>
      {isAdding || isEmpty ? (
        <LinkInput
          label={isEmpty ? 'קישור' : 'קישור גיבוי'}
          submitLabel="הוספה"
          isFocused={isAdding}
          onSubmit={(url) => put(url, null)}
          onCancel={isEmpty ? undefined : () => setIsAdding(false)}
        />
      ) : (
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.secondary} ${layout.add}`}
            aria-label="הוספת קישור גיבוי"
            onClick={() => setIsAdding(true)}
          >
            <PlusIcon /> גיבוי
          </button>
        </div>
      )}
    </section>
  );
}
