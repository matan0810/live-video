import { useId, useState, type ReactNode } from 'react';
import { Dialog } from '../components/Dialog';
import { CaretIcon } from '../components/icons';
import { SettingName } from '../settings/SettingName';
import settings from '../settings/Settings.module.css';
import { useSources } from './context';
import { SourcesLoading } from './SourcesLoading';

interface SourcesRowProps {
  label: string;
  hint: string;
  /** Closes the settings under the window too. */
  onCloseAll: () => void;
  /** The window's body, once it is known what was set. */
  children: ReactNode;
}

/** In the settings of whoever is signed in: the way to a window on sources of their own. */
export function SourcesRow({ label, hint, onCloseAll, children }: SourcesRowProps) {
  const { saved } = useSources();
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className={settings.row}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <SettingName id={id} label={label} hint={hint} />
        <CaretIcon className={`${settings.end} ${settings.onward}`} />
      </button>
      <Dialog
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          onCloseAll();
        }}
        onBack={() => setIsOpen(false)}
        title={label}
      >
        {saved ? children : <SourcesLoading />}
      </Dialog>
    </>
  );
}
