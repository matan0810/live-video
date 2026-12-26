import { Container, createPlayer } from '@videojs/react';
import { I18nProvider } from '@videojs/react/i18n';
import { videoFeatures } from '@videojs/react/video';
import type { ReactNode, RefObject } from 'react';
import { useI18n } from '../i18n/context';
import styles from './Player.module.css';

/** Video.js supplies the controls' state, auto-hiding, gestures and labels; playback stays ours. */
const { Player: MediaPlayer } = createPlayer({ features: videoFeatures });

interface PlayerFrameProps {
  /** The element that goes to full screen. */
  frameRef: RefObject<HTMLDivElement | null>;
  /** In full screen, or with no channel list on the page. */
  isImmersive: boolean;
  /** The channel guide beside the picture, while it is open. */
  guide: ReactNode;
  /** The picture and all that is over it, so that it all moves aside for the guide. */
  children: ReactNode;
}

/** The dark frame of the player: what goes to full screen, and what Video.js looks after. */
export function PlayerFrame({ frameRef, isImmersive, guide, children }: PlayerFrameProps) {
  const { language } = useI18n();
  return (
    <MediaPlayer>
      {/* Video.js's own labels (play, mute, volume) follow the site's language. */}
      <I18nProvider locale={language}>
        <Container
          ref={frameRef}
          className={styles.frame}
          data-surface="dark"
          data-immersive={isImmersive}
          data-guide={Boolean(guide)}
        >
          {guide}
          <div className={styles.screen}>{children}</div>
        </Container>
      </I18nProvider>
    </MediaPlayer>
  );
}
