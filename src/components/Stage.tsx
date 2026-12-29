import type { ReactNode } from 'react';
import type { Channel, ChannelGroup } from '../channels';
import { isRadio } from '../channels/isRadio';
import type { useChannelChoice } from '../hooks/useChannelChoice';
import { MultiViewGrid } from '../multiview/MultiViewGrid';
import type { GuideChannels } from '../player/ChannelGuide';
import { Player } from '../player/Player';
import type { PlayerStatus } from '../player/playerStatus';
import { useCounted } from '../usage/useCounted';
import { PlayerActions } from './PlayerActions';

interface StageProps {
  channels: readonly (Channel & { group?: ChannelGroup })[];
  activeChannelId: string | null;
  choice: ReturnType<typeof useChannelChoice>;
  onSelect: (channelId: string | null) => void;
  onStatusChange: (channelId: string, status: PlayerStatus) => void;
  maxTiles: number;
  guide: GuideChannels;
  isListHidden: boolean;
  isTheaterMode: boolean;
  onToggleTheater: () => void;
  resumeMaxAgeMs: number;
  favoriteIds: readonly string[];
  onToggleFavorite: (channelId: string) => void;
  /** Shown while no channel is chosen. */
  empty: ReactNode;
}

/** What is watched: one channel, several at once, or none yet. */
export function Stage({
  channels,
  activeChannelId,
  choice,
  onSelect,
  onStatusChange,
  maxTiles,
  guide,
  isListHidden,
  isTheaterMode,
  onToggleTheater,
  resumeMaxAgeMs,
  favoriteIds,
  onToggleFavorite,
  empty,
}: StageProps) {
  const { multiView, neighbours, selectByOffset, isWaiting, start } = choice;
  const { view } = multiView;
  useCounted('multi-view', view !== null && !isWaiting);
  const channel = channels.find(({ id }) => id === activeChannelId);

  if (view) {
    return (
      <MultiViewGrid
        view={view}
        channels={channels}
        maxChannels={maxTiles}
        isWaiting={isWaiting}
        onStart={start}
        startsFocused={isListHidden}
        onFocus={multiView.focus}
        onExpand={(channelId) => {
          multiView.exit();
          onSelect(channelId);
        }}
        onRemove={multiView.remove}
        onExit={() => {
          onSelect(view.focusedId);
          multiView.exit();
        }}
        onStatusChange={onStatusChange}
      />
    );
  }
  if (!channel) return empty;
  return (
    <Player
      channel={channel}
      isWaiting={isWaiting}
      onStart={start}
      onStatusChange={onStatusChange}
      isListHidden={isListHidden}
      neighbours={neighbours}
      guide={guide}
      onStep={selectByOffset}
      isTheaterMode={isTheaterMode}
      onToggleTheater={onToggleTheater}
      resumeMaxAgeMs={resumeMaxAgeMs}
      actions={
        <PlayerActions
          channel={channel}
          canMultiView={!isRadio(channel)}
          isFavorite={favoriteIds.includes(channel.id)}
          onToggleFavorite={onToggleFavorite}
          onStartMultiView={() => {
            start();
            multiView.start(channel.id);
          }}
        />
      }
    />
  );
}
