import { CaretIcon } from '../components/icons';
import { MORE_SCREENS, type Screen } from './adminPlace';
import { SCREEN_TITLE } from './screenTitle';
import { useMoreLines } from './useMoreLines';
import rows from './ChannelRow.module.css';

/** On a phone: the way to what is needed now and then, each with where it stands. */
export function MoreScreen({ token, onOpen }: { token: string; onOpen: (screen: Screen) => void }) {
  const lines = useMoreLines(token);
  return (
    <ul className={rows.list}>
      {MORE_SCREENS.map((screen) => (
        <li key={screen}>
          <button type="button" className={rows.row} onClick={() => onOpen(screen)}>
            <span className={rows.text}>
              <span className={rows.name}>{SCREEN_TITLE[screen]}</span>
              {lines[screen] && <span className={rows.meta}>{lines[screen]}</span>}
            </span>
            <CaretIcon className={rows.onward} />
          </button>
        </li>
      ))}
    </ul>
  );
}
