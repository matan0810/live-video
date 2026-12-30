import { useState, type FormEvent } from 'react';
import { LIMITER_SECONDS, REPORT_LIMITS } from '../../shared/limits';
import { REPORT_REASONS, type ReportReason } from '../../shared/reports';
import { ApiError, submitReport } from '../api/client';
import type { Channel } from '../channels';
import { useI18n } from '../i18n/context';
import type { Strings } from '../i18n/strings';
import { PrivacyLink } from '../privacy/PrivacyLink';
import styles from './ReportButton.module.css';

/** What the viewer fills in. */
export interface ReportDraft {
  reason: ReportReason;
  note: string;
  suggestedUrl: string;
}

/** Says why a report did not go through, so a blocked network is told apart from a refusal. */
function describeFailure(error: unknown, t: Strings) {
  if (!(error instanceof ApiError)) return t.reportFailed;
  if (error.status === 429)
    return error.retryAfter > LIMITER_SECONDS ? t.reportDayFull : t.reportTooMany;
  if (error.status === 0) return t.reportNoConnection;
  return t.reportFailedCode(error.status);
}

interface ReportFormProps {
  channel: Channel;
  draft: ReportDraft;
  onChange: (draft: ReportDraft) => void;
  onSent: () => void;
  onCancel: () => void;
}

/** What is wrong with the channel, an optional better link and optional details. */
export function ReportForm({ channel, draft, onChange, onSent, onCancel }: ReportFormProps) {
  const { t } = useI18n();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    try {
      await submitReport({
        channelId: channel.id,
        channelName: channel.name,
        reason: draft.reason,
        note: draft.note.trim(),
        suggestedUrl: draft.suggestedUrl.trim(),
      });
      onSent();
    } catch (caught) {
      setError(describeFailure(caught, t));
      setIsSending(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
      <fieldset className={styles.reasons}>
        <legend className={styles.label}>{t.reportQuestion}</legend>
        {REPORT_REASONS.map((option) => (
          <label key={option} className={styles.reason}>
            <input
              type="radio"
              name="reason"
              checked={draft.reason === option}
              onChange={() => onChange({ ...draft, reason: option })}
            />
            {t.reportReasons[option]}
          </label>
        ))}
      </fieldset>

      <label className={styles.field}>
        <span className={styles.label}>{t.reportLink}</span>
        <input
          className={styles.input}
          type="url"
          dir="ltr"
          placeholder="https://"
          pattern="https://.+"
          maxLength={REPORT_LIMITS.suggestedUrl}
          required={draft.reason === 'new-link'}
          value={draft.suggestedUrl}
          onChange={(event) => onChange({ ...draft, suggestedUrl: event.target.value })}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>{t.reportDetails}</span>
        <textarea
          className={styles.input}
          rows={3}
          maxLength={REPORT_LIMITS.note}
          value={draft.note}
          onChange={(event) => onChange({ ...draft, note: event.target.value })}
        />
      </label>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.buttons}>
        <button type="submit" className={styles.primary} disabled={isSending}>
          {isSending ? t.sending : t.send}
        </button>
        <button type="button" className={styles.secondary} onClick={onCancel}>
          {t.cancel}
        </button>
      </div>
      <PrivacyLink />
    </form>
  );
}
