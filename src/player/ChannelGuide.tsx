import { FullscreenEnterIcon } from '@videojs/react/icons';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { Channel } from '../channels';
import type { ChannelKind } from '../channels/channelKinds';
import { displayName } from '../channels/displayName';
import { languageBadge } from '../channels/languageBadge';
import { ChannelTile } from '../components/ChannelTile';
import { IconButton } from '../components/IconButton';
import { CloseIcon } from '../components/icons';
import { ListTabs } from '../components/ListTabs';
import { useI18n } from '../i18n/context';
import { keyName } from '../keyName';
import { moveFocusWithArrows } from '../moveFocusWithArrows';
import styles from './ChannelGuide.module.css';

/** What the guide lists: the same tab and channels as the list it stands in for. */
export interface GuideChannels {
  tab: ChannelKind;
  onTab: (tab: ChannelKind) => void;
  channels: readonly Channel[];
  unavailableChannelIds: ReadonlySet<string>;
  onSelect: (channelId: string) => void;
}

interface ChannelGuideProps extends GuideChannels {
  activeChannelId: string;
  onClose: () => void;
  /** Null while already in full screen. */
  onFullscreen: (() => void) | null;
}

const CLOSING_KEYS = new Set(['Escape', 'Back', 'KeyG']);

/**
 * Every channel beside the picture, which makes room for it, so nothing of the broadcast is
 * hidden. Made for a remote as much as for a mouse: it opens on the channel playing, the
 * arrows move, Enter (OK) plays and Back closes.
 */
export function ChannelGuide({
  tab,
  onTab,
  channels,
  unavailableChannelIds,
  onSelect,
  activeChannelId,
  onClose,
  onFullscreen,
}: ChannelGuideProps) {
  const { t, language } = useI18n();
  const guideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const guide = guideRef.current;
    const start =
      guide?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      guide?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    start?.focus({ preventScroll: true });
    start?.scrollIntoView({ block: 'center' });
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const key = keyName(event.nativeEvent);
    if (CLOSING_KEYS.has(key)) {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    moveFocusWithArrows(event);
  };

  return (
    <nav
      ref={guideRef}
      className={styles.guide}
      dir={t.dir}
      aria-label={t.channelGuide}
      onKeyDown={handleKeyDown}
      data-interactive
    >
      <div className={styles.head}>
        <ListTabs kind={tab} onChange={onTab} />
        {onFullscreen && (
          <IconButton variant="ghost" label={t.fullscreen} onClick={onFullscreen}>
            <FullscreenEnterIcon />
          </IconButton>
        )}
        <IconButton variant="ghost" label={t.closeGuide} onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </div>
      <ul className={styles.grid}>
        {channels.map((channel) => (
          <li key={channel.id}>
            <button
              type="button"
              className={styles.channel}
              aria-pressed={channel.id === activeChannelId}
              data-unavailable={unavailableChannelIds.has(channel.id)}
              onClick={() => {
                onSelect(channel.id);
                onClose();
              }}
            >
              <ChannelTile
                channel={channel}
                badge={languageBadge(channel)}
                className={styles.tile}
              />
              <span className={styles.name}>
                <bdi>{displayName(channel, language)}</bdi>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
