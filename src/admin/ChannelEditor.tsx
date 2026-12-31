import { useEffect, useRef } from 'react';
import { CHANNEL_GROUPS } from '../channels';
import { IconButton } from '../components/IconButton';
import { BackIcon, CloseIcon } from '../components/icons';
import type { DailyCheck } from './channelHealth';
import { ChannelLinks } from './ChannelLinks';
import { ChannelMoreDetails } from './ChannelMoreDetails';
import { ConfirmButton } from './ConfirmButton';
import type { DraftChannel } from './drafts';
import { groupLabel } from './groupLabel';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';
import shell from './AdminShell.module.css';
import layout from './ChannelEditor.module.css';

interface ChannelEditorProps {
  draft: DraftChannel;
  daily: DailyCheck;
  checks: ReadonlyMap<string, StreamCheckState>;
  startsReplacing: boolean;
  onChange: (draft: DraftChannel) => void;
  onCheck: (urls: readonly string[]) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** One channel: a screen of its own on a phone, beside the list on a wide screen. */
export function ChannelEditor({
  draft,
  daily,
  checks,
  startsReplacing,
  onChange,
  onCheck,
  onRemove,
  onClose,
}: ChannelEditorProps) {
  const update = (changes: Partial<DraftChannel>) => onChange({ ...draft, ...changes });
  const titleRef = useRef<HTMLHeadingElement>(null);
  // What was pressed is out of sight on a phone: go on from here. A field that is ready keeps it.
  useEffect(() => {
    if (!startsReplacing) titleRef.current?.focus();
  }, [startsReplacing]);

  return (
    <section className={layout.editor} aria-labelledby="editor-title">
      <header className={shell.header}>
        <button
          type="button"
          className={`${shell.back} ${shell.onPhone}`}
          aria-label="חזרה לרשימה"
          onClick={onClose}
        >
          <BackIcon />
        </button>
        <h1 id="editor-title" ref={titleRef} tabIndex={-1} className={shell.title}>
          <bdi>{draft.name.trim() || 'ערוץ חדש'}</bdi>
        </h1>
        <IconButton label="סגירה" variant="ghost" className={shell.onWide} onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </header>

      <ChannelLinks
        draft={draft}
        daily={daily}
        checks={checks}
        startsReplacing={startsReplacing}
        onChange={onChange}
        onCheck={onCheck}
      />
      <label className={styles.field}>
        <span className={styles.label}>שם</span>
        <input
          className={styles.input}
          value={draft.name}
          onChange={(event) => update({ name: event.target.value })}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>קבוצה</span>
        <select
          className={styles.input}
          value={draft.group}
          onChange={(event) => {
            const group = CHANNEL_GROUPS.find((known) => known === event.target.value);
            if (group) update({ group });
          }}
        >
          {CHANNEL_GROUPS.map((group) => (
            <option key={group} value={group}>
              {groupLabel(group)}
            </option>
          ))}
        </select>
      </label>
      <ChannelMoreDetails draft={draft} onChange={update} />
      <div className={styles.actions}>
        <ConfirmButton
          isDanger
          label="מחיקת הערוץ"
          confirmLabel="למחוק את הערוץ? לחצו שוב"
          onConfirm={onRemove}
        />
      </div>
    </section>
  );
}
