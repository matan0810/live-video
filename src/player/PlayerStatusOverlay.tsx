import { useI18n } from '../i18n/context';
import type { OwnLinkOpener } from '../sources/ownLinkOpener';
import type { PlayerStatus } from './playerStatus';
import styles from './Player.module.css';

interface PlayerStatusOverlayProps {
  status: PlayerStatus;
  name: string;
  /** Kept on the list with no link: nothing to retry. */
  hasNoLink: boolean;
  /** The browser cannot play the stream's format: retrying would not help. */
  isUnsupportedFormat: boolean;
  /** Its servers refuse: it is not tried again every few seconds. */
  isRefused: boolean;
  errorDetail: string | null;
  onRetry: () => void;
  /** Just pressed "try again": say so for a moment, even if it fails again at once. */
  isRetrying: boolean;
  /** False for radio, whose card says it is connecting by itself. */
  showsLoading: boolean;
  /** The window of a link of one's own; null for whoever cannot set one. */
  ownLink: OwnLinkOpener | null;
}

/** What the player says over the video while loading or when a channel cannot play. */
export function PlayerStatusOverlay({
  status,
  name,
  hasNoLink,
  isUnsupportedFormat,
  isRefused,
  errorDetail,
  onRetry,
  isRetrying,
  showsLoading,
  ownLink,
}: PlayerStatusOverlayProps) {
  const { t } = useI18n();
  const failedHint = isRefused ? t.refusedHint : t.retryingSoon;
  const ownLinkButton = ownLink && (
    <button type="button" className={styles.secondaryButton} onClick={ownLink.open}>
      {ownLink.isSet ? t.ownLink : t.ownLinkAdd}
    </button>
  );
  return (
    <>
      {isRetrying && (
        <div className={styles.overlay} data-passive="true" role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <span>{t.retrying(name)}</span>
        </div>
      )}

      {!isRetrying && status === 'loading' && showsLoading && (
        <div className={styles.overlay} data-passive="true" role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <span>{t.loading(name)}</span>
        </div>
      )}

      {!isRetrying && status === 'error' && hasNoLink && (
        <div className={styles.overlay} role="alert">
          <strong className={styles.errorTitle}>{t.noLinkTitle(name)}</strong>
          <span className={styles.errorHint}>{t.noLinkHint}</span>
          {ownLinkButton && <div className={styles.errorButtons}>{ownLinkButton}</div>}
        </div>
      )}

      {!isRetrying && status === 'error' && !hasNoLink && (
        <div className={styles.overlay} role="alert">
          <strong className={styles.errorTitle}>{t.channelUnavailable(name)}</strong>
          <span className={styles.errorHint}>
            {isUnsupportedFormat ? t.unsupportedFormat : failedHint}
          </span>
          {errorDetail && !isUnsupportedFormat && (
            <span className={styles.errorDetail} dir="ltr">
              {errorDetail}
            </span>
          )}
          <div className={styles.errorButtons}>
            {!isUnsupportedFormat && (
              <button type="button" className={styles.primaryButton} onClick={onRetry}>
                {t.retryNow}
              </button>
            )}
            {ownLinkButton}
          </div>
        </div>
      )}
    </>
  );
}
