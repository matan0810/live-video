import type { Report } from '../../shared/reports';
import { STRINGS } from '../i18n/strings';
import { CheckBadge } from './CheckBadge';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';

interface ReportLinesProps {
  reports: readonly Report[];
  checks: ReadonlyMap<string, StreamCheckState>;
  onCheck: (urls: readonly string[]) => void;
  /** Makes a suggested link the channel's first; null when there is no such channel. */
  onUse: ((url: string) => void) | null;
}

const dateFormat = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeStyle: 'short' });

/** What viewers said about a channel, each with the link they suggested, if any. */
export function ReportLines({ reports, checks, onCheck, onUse }: ReportLinesProps) {
  return reports.map((report) => {
    const { suggestedUrl } = report;
    return (
      <div key={report.id} className={styles.report}>
        <p className={styles.muted}>
          דיווח של צופה: {STRINGS.he.reportReasons[report.reason]} ·{' '}
          {dateFormat.format(new Date(report.createdAt))}
        </p>
        {report.note && <p className={styles.note}>{report.note}</p>}
        {suggestedUrl && (
          <>
            <p className={styles.url} dir="ltr">
              {suggestedUrl}
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.secondary}
                onClick={() => onCheck([suggestedUrl])}
              >
                בדיקת ההצעה
              </button>
              {onUse && (
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => onUse(suggestedUrl)}
                >
                  הגדרה כקישור הראשי
                </button>
              )}
              <CheckBadge state={checks.get(suggestedUrl)} />
            </div>
          </>
        )}
      </div>
    );
  });
}
