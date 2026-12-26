import type { Tone } from './channelHealth';
import styles from './StatusDot.module.css';

/** A coloured dot: green works, amber works with something to know, red does not, grey unknown. */
export function StatusDot({ tone }: { tone: Tone }) {
  return <i className={styles.dot} data-tone={tone} aria-hidden="true" />;
}
