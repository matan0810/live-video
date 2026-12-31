import { checkProgress } from './attention';
import { draftSources, type DraftChannel } from './drafts';
import type { StreamCheckState } from './useStreamChecks';
import styles from './Admin.module.css';

interface CheckAllButtonProps {
  drafts: readonly DraftChannel[];
  checks: ReadonlyMap<string, StreamCheckState>;
  onCheck: (urls: readonly string[]) => void;
}

/** Checks every link from this browser, and says how far it has come. */
export function CheckAllButton({ drafts, checks, onCheck }: CheckAllButtonProps) {
  const { total, done, running } = checkProgress(drafts, checks);
  return (
    <button
      type="button"
      className={styles.secondary}
      disabled={running > 0}
      onClick={() => onCheck(drafts.flatMap(draftSources))}
    >
      {running > 0 ? `נבדקו ${done} מתוך ${total}` : 'בדיקת הכל'}
    </button>
  );
}
