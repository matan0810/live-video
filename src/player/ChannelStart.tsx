import type { RefObject } from 'react';
import type { Channel } from '../channels';
import { ChannelTile } from '../components/ChannelTile';
import { useI18n } from '../i18n/context';
import { StartOverlay } from './StartOverlay';

interface ChannelStartProps {
  channel: Channel;
  name: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  startsFocused: boolean;
}

/** The channel watched last, waiting to be played (useStartOnPlay.ts hears the press). */
export function ChannelStart({ channel, name, videoRef, startsFocused }: ChannelStartProps) {
  const { t } = useI18n();
  return (
    <StartOverlay
      label={t.play(name)}
      // Always plays, never toggles: the second press of a double click must not pause it.
      onStart={() => void videoRef.current?.play().catch(() => undefined)}
      startsFocused={startsFocused}
    >
      <ChannelTile channel={channel} />
      <bdi>{name}</bdi>
    </StartOverlay>
  );
}
