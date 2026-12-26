import { FullscreenEnterIcon, FullscreenExitIcon, PipEnterIcon } from '@videojs/react/icons';
import { TheaterIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { ControlButton } from './ControlButton';
import styles from './PlayerControls.module.css';

interface ViewButtonsProps {
  /** Null where there is no picture to take out of the page, or no way to. */
  onPictureInPicture: (() => void) | null;
  isTheaterMode: boolean;
  onToggleTheater: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

/** Where the picture is shown: in a small window, wide on the page, or on the whole screen. */
export function ViewButtons({
  onPictureInPicture,
  isTheaterMode,
  onToggleTheater,
  isFullscreen,
  onToggleFullscreen,
}: ViewButtonsProps) {
  const { t } = useI18n();
  return (
    <>
      {onPictureInPicture && (
        <ControlButton
          className={styles.pip}
          label={t.pictureInPicture}
          onClick={onPictureInPicture}
        >
          <PipEnterIcon />
        </ControlButton>
      )}
      {!isFullscreen && (
        <ControlButton
          className={styles.theater}
          label={isTheaterMode ? t.theaterOff : t.theaterOn}
          onClick={onToggleTheater}
        >
          <TheaterIcon />
        </ControlButton>
      )}
      <ControlButton label={t.fullscreen} onClick={onToggleFullscreen}>
        {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
      </ControlButton>
    </>
  );
}
