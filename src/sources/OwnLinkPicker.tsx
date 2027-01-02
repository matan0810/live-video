import { useId } from 'react';
import { displayName } from '../channels/displayName';
import { CaretIcon } from '../components/icons';
import { useI18n } from '../i18n/context';
import { useList } from '../channels/listContext';
import { useSources } from './context';
import { channelsToLink } from './ownLinkLists';
import styles from './Sources.module.css';

const KINDS = [
  { kind: 'tv', label: 'tabTv' },
  { kind: 'radio', label: 'tabRadio' },
] as const;

interface OwnLinkPickerProps {
  /** Empty while none is chosen. */
  channelId: string;
  onPick: (channelId: string) => void;
}

/** Which channel to give a link: the device's own list, of those that have none yet. */
export function OwnLinkPicker({ channelId, onPick }: OwnLinkPickerProps) {
  const { t, language } = useI18n();
  const { own } = useSources();
  const channels = useList();
  const id = useId();
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {t.ownLinkPick}
      </label>
      <span className={styles.picker}>
        <select
          id={id}
          className={styles.input}
          value={channelId}
          onChange={(event) => onPick(event.target.value)}
        >
          <option value="">{t.ownLinkPickNone}</option>
          {KINDS.map(({ kind, label }) => (
            <optgroup key={kind} label={t[label]}>
              {channelsToLink(own, channels, kind).map((channel) => (
                <option key={channel.id} value={channel.id}>
                  {displayName(channel, language)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <CaretIcon />
      </span>
    </div>
  );
}
