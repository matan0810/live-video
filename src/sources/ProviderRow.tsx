import { useState } from 'react';
import { Dialog } from '../components/Dialog';
import { CaretIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { SettingName } from '../settings/SettingName';
import settings from '../settings/Settings.module.css';
import { useSources } from './context';
import { ProviderForm } from './ProviderForm';
import { SourcesLoading } from './SourcesLoading';

/** In the settings of whoever is signed in: the way to the window of their own server. */
export function ProviderRow({ onCloseAll }: { onCloseAll: () => void }) {
  const { t } = useI18n();
  const { saved } = useSources();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={settings.row}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <SettingName id="own-server" label={t.provider} hint={t.providerHint} />
        <CaretIcon className={`${settings.end} ${settings.onward}`} />
      </button>
      <Dialog
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          onCloseAll();
        }}
        onBack={() => setIsOpen(false)}
        title={t.provider}
      >
        {saved ? <ProviderForm /> : <SourcesLoading />}
      </Dialog>
    </>
  );
}
