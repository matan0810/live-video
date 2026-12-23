import { PlayIcon } from '@videojs/react/icons';
import type { RefObject } from 'react';
import { useI18n } from '../i18n/context';
import type { Episode } from './episodes';
import styles from './RecentPrograms.module.css';

interface EpisodeRowProps {
  episode: Episode;
  isChosen: boolean;
  audioRef: RefObject<HTMLAudioElement | null>;
  onChoose: (episode: Episode) => void;
  /** The recording started to sound. */
  onPlay: () => void;
}

/** One recording; once chosen, the browser's own audio controls open under it. */
export function EpisodeRow({ episode, isChosen, audioRef, onChoose, onPlay }: EpisodeRowProps) {
  const { t, language } = useI18n();
  const day = new Date(episode.publishedAt).toLocaleDateString(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
  });
  const details = [
    episode.program,
    day,
    ...(episode.seconds === null ? [] : [t.programMinutes(Math.ceil(episode.seconds / 60))]),
  ];
  return (
    <li className={styles.episode} data-chosen={isChosen}>
      <button
        type="button"
        className={styles.play}
        aria-pressed={isChosen}
        onClick={() => onChoose(episode)}
      >
        <PlayIcon className={styles.playIcon} aria-hidden="true" />
        <span className={styles.text}>
          <bdi className={styles.title}>{episode.title}</bdi>
          <span className={styles.details}>{details.join(' · ')}</span>
        </span>
      </button>
      {isChosen && (
        <audio
          ref={audioRef}
          className={styles.audio}
          src={episode.url}
          controls
          autoPlay
          onPlay={onPlay}
        />
      )}
    </li>
  );
}
