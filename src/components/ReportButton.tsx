import { useState } from 'react';
import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { useI18n } from '../i18n/context';
import { Dialog } from './Dialog';
import { IconButton } from './IconButton';
import { FlagIcon } from './icons';
import { ReportForm, type ReportDraft } from './ReportForm';
import styles from './ReportButton.module.css';

const EMPTY_REPORT: ReportDraft = { reason: 'not-working', note: '', suggestedUrl: '' };

interface ReportButtonProps {
  channel: Channel;
}

/** Lets a viewer tell the admin that something is wrong with the current channel. */
export function ReportButton({ channel }: ReportButtonProps) {
  const { t, language } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  /** Kept here, so closing the window by mistake loses nothing that was written. */
  const [draft, setDraft] = useState<ReportDraft>(EMPTY_REPORT);

  const open = () => {
    setIsSent(false);
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);

  return (
    <>
      <IconButton label={t.report} onClick={open}>
        <FlagIcon />
      </IconButton>

      <Dialog
        isOpen={isOpen}
        onClose={close}
        title={isSent ? t.reportSent : t.reportTitle(displayName(channel, language))}
        isNarrow
      >
        {isSent ? (
          <div className={styles.buttons}>
            <button type="button" className={styles.primary} onClick={close}>
              {t.close}
            </button>
          </div>
        ) : (
          <ReportForm
            channel={channel}
            draft={draft}
            onChange={setDraft}
            onSent={() => {
              setIsSent(true);
              setDraft({ ...EMPTY_REPORT, reason: draft.reason });
            }}
            onCancel={close}
          />
        )}
      </Dialog>
    </>
  );
}
