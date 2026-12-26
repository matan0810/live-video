import { useI18n } from '../i18n/context';
import styles from './Player.module.css';

interface PlayerNoticesProps {
  /** The sleep timer has just paused the player. */
  hasSleepStopped: boolean;
  /** The browser muted the channel so that it may start by itself; null when it did not. */
  onUnmute: (() => void) | null;
}

/** Short notices over the picture, about its sound. */
export function PlayerNotices({ hasSleepStopped, onUnmute }: PlayerNoticesProps) {
  const { t } = useI18n();
  return (
    <>
      {hasSleepStopped && (
        <p className={styles.sleepStopped} role="status">
          {t.sleepStopped}
        </p>
      )}
      {onUnmute && (
        <button type="button" className={styles.unmute} onClick={onUnmute}>
          {t.autoMuted}
        </button>
      )}
    </>
  );
}
