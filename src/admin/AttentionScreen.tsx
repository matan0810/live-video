import { useState } from 'react';
import type { Report } from '../../shared/reports';
import { AttentionCard } from './AttentionCard';
import { isStale, type Attention } from './attention';
import type { DailyCheck } from './channelHealth';
import { ChannelRow } from './ChannelRow';
import { CheckAllButton } from './CheckAllButton';
import type { DraftChannel } from './drafts';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';
import rows from './ChannelRow.module.css';

interface AttentionScreenProps {
  drafts: readonly DraftChannel[];
  attention: Attention;
  daily: DailyCheck;
  /** Whether the viewers' reports are known yet. */
  hasReports: boolean;
  checks: ReadonlyMap<string, StreamCheckState>;
  openKey: string | null;
  onOpen: (key: string, isReplacing?: boolean) => void;
  onCheck: (urls: readonly string[]) => void;
  onChange: (draft: DraftChannel) => void;
  onHandled: (reports: readonly Report[]) => void;
}

const relativeTime = new Intl.RelativeTimeFormat('he', { numeric: 'auto' });

function ago(checkedAt: string, now: number) {
  const hours = Math.round((Date.parse(checkedAt) - now) / (60 * 60 * 1000));
  return Math.abs(hours) < 48
    ? relativeTime.format(hours, 'hour')
    : relativeTime.format(Math.round(hours / 24), 'day');
}

/** What is known, and since when, in a line. */
function CheckedLine({ daily, good, unchecked }: { daily: DailyCheck } & Attention) {
  // The page is opened fresh for each visit, so the time it was opened is close enough.
  const [now] = useState(() => Date.now());
  if (daily === undefined) return <p className={styles.muted}>טוען את הבדיקה האחרונה…</p>;
  const counts = [`${good} תקינים`, unchecked > 0 ? `${unchecked} לא נבדקו` : null];
  return (
    <p className={styles.muted}>
      {[
        daily === 'unavailable' && 'הבדיקה היומית לא נטענה',
        daily === null && 'עוד לא הייתה בדיקה יומית',
        daily && daily !== 'unavailable' && `בדיקה יומית: ${ago(daily.checkedAt, now)}`,
        ...counts,
      ]
        .filter(Boolean)
        .join(' · ')}
      {daily && daily !== 'unavailable' && isStale(daily.checkedAt, now) && (
        <strong className={styles.error}> הבדיקה היומית לא רצה מאז: כדאי להציץ ב-Actions.</strong>
      )}
    </p>
  );
}

/** Where the admin area opens: each channel that needs something once, with what to do about it. */
export function AttentionScreen({
  drafts,
  attention,
  daily,
  hasReports,
  checks,
  openKey,
  onOpen,
  onCheck,
  onChange,
  onHandled,
}: AttentionScreenProps) {
  const { urgent, notable } = attention;
  return (
    <div className={styles.section}>
      <div className={styles.checked}>
        <CheckedLine daily={daily} {...attention} />
        <CheckAllButton drafts={drafts} checks={checks} onCheck={onCheck} />
      </div>
      {urgent.length === 0 && hasReports && daily !== undefined && (
        <p className={styles.card}>אין מה לטפל.</p>
      )}
      <ul className={styles.list}>
        {urgent.map((item) => (
          <AttentionCard
            key={item.key}
            item={item}
            daily={daily}
            checks={checks}
            onOpen={onOpen}
            onCheck={onCheck}
            onChange={onChange}
            onHandled={onHandled}
          />
        ))}
      </ul>
      {notable.length > 0 && (
        <>
          <h2 className={styles.smallHeading}>טוב לדעת</h2>
          <ul className={rows.list}>
            {notable.map(({ draft, health }) => (
              <li key={draft.key}>
                <ChannelRow
                  draft={draft}
                  health={health}
                  isOpen={openKey === draft.key}
                  onOpen={() => onOpen(draft.key)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
