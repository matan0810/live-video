import { NoLinkIcon, PersonIcon } from '../components/icons';
import { useSources } from '../sources/context';
import styles from './ChannelRow.module.css';

/** A channel the viewers have no link for: nobody has, or the admin alone, by a link of their own. */
export function NoLinkMark({ channelId }: { channelId: string }) {
  const { own, provided } = useSources();
  const isMine = channelId in own || channelId in provided;
  return (
    <span className={`${styles.meta} ${styles.noLink}`}>
      {isMine ? <PersonIcon /> : <NoLinkIcon />}
      {isMine ? 'רק אצלך' : 'בלי קישור'}
    </span>
  );
}
