import { CaretIcon } from '../components/icons';
import { IconButton } from '../components/IconButton';
import styles from './ChannelRow.module.css';
import shell from './AdminShell.module.css';

interface MoveButtonsProps {
  name: string;
  onMove: (offset: -1 | 1) => void;
}

/** Moves a channel one place, up or down the list. */
export function MoveButtons({ name, onMove }: MoveButtonsProps) {
  return (
    <span className={styles.move}>
      <IconButton label={`${name}: הזזה למעלה`} onClick={() => onMove(-1)}>
        <CaretIcon className={shell.up} />
      </IconButton>
      <IconButton label={`${name}: הזזה למטה`} onClick={() => onMove(1)}>
        <CaretIcon />
      </IconButton>
    </span>
  );
}
