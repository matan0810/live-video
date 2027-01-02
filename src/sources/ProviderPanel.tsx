import { useRef, useState } from 'react';
import { useSecondPress } from '../hooks/useSecondPress';
import { useI18n } from '../i18n/context';
import { useSources } from './context';
import { ProviderForm } from './ProviderForm';
import { ProviderStatus } from './ProviderStatus';
import styles from './Sources.module.css';
import { useSave } from './useSave';

/** A server of one's own: how it is doing first, and its address and key only when asked for. */
export function ProviderPanel() {
  const { t } = useI18n();
  const { saved, saveProvider, provider, channels } = useSources();
  const [isEditing, setIsEditing] = useState(false);
  /** Back from the fields, the keyboard goes on from where it opened them. */
  const wasEditing = useRef(false);
  const { isSaving, error, save } = useSave();
  const disconnect = useSecondPress(
    () =>
      void save(
        () => saveProvider(null),
        () => undefined,
      ),
  );
  const stopEditing = () => {
    wasEditing.current = true;
    setIsEditing(false);
  };

  if (!saved?.providerUrl) {
    return (
      <div className={styles.form}>
        <p className={styles.intro}>{t.providerHint}</p>
        <ProviderForm onSaved={stopEditing} />
      </div>
    );
  }
  return (
    <div className={styles.form}>
      <ProviderStatus provider={provider} channels={channels} />
      {isEditing ? (
        <ProviderForm onSaved={stopEditing} onCancel={stopEditing} />
      ) : (
        <button
          ref={(button) => {
            if (button && wasEditing.current) button.focus();
            wasEditing.current = false;
          }}
          type="button"
          className={styles.detailsRow}
          onClick={() => setIsEditing(true)}
        >
          <span className={styles.details}>
            {t.providerDetails}
            <bdi className={styles.host}>{new URL(saved.providerUrl).host}</bdi>
          </span>
          <span className={styles.change}>{t.providerChange}</span>
        </button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className={styles.disconnect}
        data-asking={disconnect.isConfirming}
        disabled={isSaving}
        onClick={disconnect.press}
      >
        {disconnect.isConfirming ? t.providerDisconnectSure : t.providerDisconnect}
      </button>
    </div>
  );
}
