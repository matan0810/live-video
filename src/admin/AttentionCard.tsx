import type { Report } from '../../shared/reports';
import type { AttentionItem } from './attention';
import { isOnlySilent, type DailyCheck } from './channelHealth';
import { draftSources, withPrimarySource, type DraftChannel } from './drafts';
import { DraftTile } from './DraftTile';
import { ReportLines } from './ReportLines';
import { StatusDot } from './StatusDot';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';
import rows from './ChannelRow.module.css';

interface AttentionCardProps {
  item: AttentionItem;
  daily: DailyCheck;
  checks: ReadonlyMap<string, StreamCheckState>;
  onOpen: (key: string, isReplacing?: boolean) => void;
  onCheck: (urls: readonly string[]) => void;
  onChange: (draft: DraftChannel) => void;
  onHandled: (reports: readonly Report[]) => void;
}

/** One channel, how it is doing, what viewers said, and the buttons that settle it. */
export function AttentionCard({
  item,
  daily,
  checks,
  onOpen,
  onCheck,
  onChange,
  onHandled,
}: AttentionCardProps) {
  const { draft, health, reports } = item;
  const isBroken = health?.tone === 'bad';
  return (
    <li className={styles.card}>
      <div className={styles.cardTop}>
        {draft && <DraftTile draft={draft} />}
        <span className={rows.text}>
          <strong>
            <bdi>{draft?.name ?? reports[0]?.channelName}</bdi>
          </strong>
          <span className={rows.meta}>
            {health && <StatusDot tone={health.tone} />}
            {health?.text ?? 'כבר לא ברשימה'}
          </span>
        </span>
      </div>
      <ReportLines
        reports={reports}
        checks={checks}
        onCheck={onCheck}
        onUse={
          draft &&
          ((url) => {
            onChange(withPrimarySource(draft, url));
            onCheck([url]);
          })
        }
      />
      <div className={styles.actions}>
        {draft && (
          <>
            <button
              type="button"
              className={isBroken ? styles.primary : styles.secondary}
              onClick={() => onOpen(draft.key, isBroken)}
            >
              {isBroken ? 'החלפת קישור' : 'עריכה'}
            </button>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => onCheck(draftSources(draft))}
            >
              בדיקה
            </button>
            {isOnlySilent(draft, daily) && (
              <button
                type="button"
                className={styles.secondary}
                onClick={() => onChange({ ...draft, limits: [...draft.limits, 'no-sound'] })}
              >
                סימון ״בלי קול״
              </button>
            )}
          </>
        )}
        {reports.length > 0 && (
          <button type="button" className={styles.secondary} onClick={() => onHandled(reports)}>
            {reports.length > 1 ? `טופלו (${reports.length})` : 'טופל'}
          </button>
        )}
      </div>
    </li>
  );
}
