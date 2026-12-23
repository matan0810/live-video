import { useEffect, useState } from 'react';
import { CaretIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import type { Episode } from './episodes';
import { EpisodeRow } from './EpisodeRow';
import { fetchEpisodes } from './fetchEpisodes';
import type { Program } from './stationPrograms';
import type { EpisodePlayer } from './useEpisodePlayer';
import styles from './RecentPrograms.module.css';

interface RecentProgramsProps {
  programs: readonly Program[];
  player: EpisodePlayer;
}

/** A station's latest recorded programmes, folded until asked for; nothing loads before. */
export function RecentPrograms({ programs, player }: RecentProgramsProps) {
  const { t } = useI18n();
  const { audioRef, episode: chosen, choose, handlePlay } = player;
  const [isOpen, setIsOpen] = useState(false);
  const [episodes, setEpisodes] = useState<Episode[] | 'failed' | null>(null);
  const isLoading = isOpen && episodes === null;

  useEffect(() => {
    if (!isLoading) return;
    const controller = new AbortController();
    fetchEpisodes(programs, controller.signal)
      .then(setEpisodes)
      .catch(() => {
        if (!controller.signal.aborted) setEpisodes('failed');
      });
    return () => controller.abort();
  }, [isLoading, programs]);

  const toggle = () => {
    setIsOpen(!isOpen);
    // Opening again after a failure is another try.
    if (!isOpen && episodes === 'failed') setEpisodes(null);
  };

  return (
    <section className={styles.programs} data-programs={isOpen ? 'open' : 'closed'}>
      <h3 className={styles.heading}>
        <button type="button" className={styles.toggle} aria-expanded={isOpen} onClick={toggle}>
          <CaretIcon className={styles.caret} />
          {t.recentPrograms}
        </button>
      </h3>
      {/* Folding keeps the recording playing, so the list is hidden rather than removed. */}
      <div hidden={!isOpen}>
        {isLoading && <p className={styles.note}>{t.programsLoading}</p>}
        {episodes === 'failed' && <p className={styles.note}>{t.programsFailed}</p>}
        {Array.isArray(episodes) && (
          <ul className={styles.list}>
            {episodes.map((episode) => (
              <EpisodeRow
                key={episode.url}
                episode={episode}
                isChosen={episode.url === chosen?.url}
                audioRef={audioRef}
                onChoose={choose}
                onPlay={handlePlay}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
