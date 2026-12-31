import { useMemo } from 'react';
import { useHlsPlayer } from '../player/useHlsPlayer';
import styles from './ChannelEditor.module.css';

/** Plays one link as the site would, to see and hear what it really shows. */
export function LinkPreview({ url }: { url: string }) {
  // The player starts over for a new list, so it must be the same one while the link is.
  const sources = useMemo(() => [url], [url]);
  const { videoRef, status, errorDetail } = useHlsPlayer(sources);
  return (
    <div className={styles.preview}>
      <video ref={videoRef} className={styles.video} controls playsInline />
      {status === 'loading' && <p role="status">טוען…</p>}
      {status === 'error' && (
        <p role="alert">
          הקישור לא מתנגן כאן{errorDetail && <bdi dir="ltr"> ({errorDetail})</bdi>}
        </p>
      )}
    </div>
  );
}
