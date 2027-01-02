import { useRef } from 'react';
import type { Channel } from '../channels';
import { displayName } from '../channels/displayName';
import { PlusIcon, SpeakerIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import type { PlayerStatus } from '../player/playerStatus';
import { StartOverlay } from '../player/StartOverlay';
import type { MultiView } from './multiView';
import { MultiViewTile } from './MultiViewTile';
import styles from './MultiViewGrid.module.css';

interface MultiViewGridProps {
  view: MultiView;
  channels: readonly Channel[];
  maxChannels: number;
  /** The site just opened: one press plays them all. */
  isWaiting: boolean;
  onStart: () => void;
  /** TV mode: the play button is ready for the remote. */
  startsFocused: boolean;
  onFocus: (channelId: string) => void;
  onExpand: (channelId: string) => void;
  onRemove: (channelId: string) => void;
  onExit: () => void;
  onStatusChange: (channelId: string, status: PlayerStatus) => void;
}

/**
 * Several channels at once, in a grid: two side by side, then two by two (stacked on a
 * phone). Free places invite picking another channel from the list.
 */
export function MultiViewGrid({
  view,
  channels,
  maxChannels,
  isWaiting,
  onStart,
  startsFocused,
  onFocus,
  onExpand,
  onRemove,
  onExit,
  onStatusChange,
}: MultiViewGridProps) {
  const { t, language } = useI18n();
  const gridRef = useRef<HTMLDivElement>(null);
  const start = () => {
    // Within the press itself: a phone allows sound only on an element played then.
    for (const video of gridRef.current?.querySelectorAll('video') ?? [])
      video.play().catch(() => undefined);
    onStart();
  };
  const shown = view.channelIds.flatMap(
    (id) => channels.find((channel) => channel.id === id) ?? [],
  );
  // Two places until a third channel is added, then four; never more than fit the screen.
  const places = Math.min(maxChannels, shown.length <= 2 ? 2 : 4);
  const free = Math.max(0, places - shown.length);

  return (
    <div className={styles.multiView}>
      <div ref={gridRef} className={styles.grid} data-places={places} data-surface="dark">
        {shown.map((channel) => (
          <MultiViewTile
            key={channel.id}
            channel={channel}
            isFocused={channel.id === view.focusedId}
            isWaiting={isWaiting}
            onFocus={() => onFocus(channel.id)}
            onExpand={() => onExpand(channel.id)}
            onRemove={() => onRemove(channel.id)}
            onStatusChange={onStatusChange}
          />
        ))}
        {Array.from({ length: free }, (_, index) => (
          <div key={index} className={styles.free}>
            {t.multiViewEmpty}
          </div>
        ))}
        {isWaiting && (
          <StartOverlay label={t.playAll} onStart={start} startsFocused={startsFocused}>
            <bdi>{shown.map((channel) => displayName(channel, language)).join(' · ')}</bdi>
          </StartOverlay>
        )}
      </div>
      <div className={styles.bar}>
        <ul className={styles.hints}>
          <li>
            <PlusIcon />
            {t.multiViewHint(maxChannels)}
          </li>
          <li>
            <SpeakerIcon />
            {t.multiViewSoundHint}
          </li>
        </ul>
        <button type="button" className={styles.exit} onClick={onExit}>
          {t.multiViewExit}
        </button>
      </div>
    </div>
  );
}
