import { SeekIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { ControlButton } from './ControlButton';
import type { useDvr } from './useDvr';
import styles from './PlayerControls.module.css';

const SEEK_STEP_SECONDS = 10;

/** Ten seconds back or forward, for channels that keep past minutes; set apart by a line. */
export function SeekButtons({ dvr }: { dvr: ReturnType<typeof useDvr> }) {
  const { t } = useI18n();
  return (
    <>
      <ControlButton
        className={styles.skip}
        label={t.seekBack(SEEK_STEP_SECONDS)}
        onClick={() => dvr.seekBy(-SEEK_STEP_SECONDS)}
        disabled={dvr.secondsBehindLive >= dvr.windowSeconds}
      >
        <SeekIcon direction="back" seconds={SEEK_STEP_SECONDS} />
      </ControlButton>
      <ControlButton
        className={styles.skip}
        label={t.seekForward(SEEK_STEP_SECONDS)}
        onClick={() => dvr.seekBy(SEEK_STEP_SECONDS)}
        disabled={dvr.isLive}
      >
        <SeekIcon direction="forward" seconds={SEEK_STEP_SECONDS} />
      </ControlButton>
      <span className={`${styles.divider} ${styles.skip}`} aria-hidden="true" />
    </>
  );
}
