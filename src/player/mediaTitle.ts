import type { NowPlaying } from '../../shared/nowPlaying';
import type { Episode } from '../programs/episodes';

/** What the lock screen says: the recording heard, else the song on, else the channel. */
export function mediaTitle(name: string, episode: Episode | null, nowPlaying: NowPlaying | null) {
  if (episode) return { title: episode.title, artist: `${episode.program} · ${name}` };
  if (!nowPlaying) return { title: name };
  const { title, artist } = nowPlaying;
  return { title, artist: artist ? `${artist} · ${name}` : name };
}
