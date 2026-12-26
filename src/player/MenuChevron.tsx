import styles from './MoreMenu.module.css';

/** The arrow of a menu row that opens a list, and of the way back from it. */
export function MenuChevron() {
  return (
    <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
