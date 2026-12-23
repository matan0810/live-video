import { useRef } from 'react';
import { useI18n } from '../i18n/context';
import { LIST_LAYOUTS, type ListLayout } from '../listLayout';
import { RESUME_CHOICES, type ResumeChoice } from '../player/resumeSetting';
import { THEMES, type Theme } from '../theme';
import { IconButton } from './IconButton';
import { GearIcon } from './icons';
import { LanguagePicker } from './LanguagePicker';
import { SettingChoice } from './SettingChoice';
import styles from './AboutButton.module.css';

interface SettingsButtonProps {
  theme: Theme;
  onTheme: (theme: Theme) => void;
  listLayout: ListLayout;
  onListLayout: (layout: ListLayout) => void;
  isBigScreen: boolean;
  onBigScreen: (isBigScreen: boolean) => void;
  resume: ResumeChoice;
  onResume: (resume: ResumeChoice) => void;
}

/** A gear in the header opening the site's few settings: language, look, list, big screen. */
export function SettingsButton({
  theme,
  onTheme,
  listLayout,
  onListLayout,
  isBigScreen,
  onBigScreen,
  resume,
  onResume,
}: SettingsButtonProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = () => {
    dialogRef.current?.showModal();
    // Not on the first setting, which would open with a focus ring nobody asked for.
    dialogRef.current?.focus();
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <IconButton label={t.settings} variant="ghost" onClick={open}>
        <GearIcon />
      </IconButton>

      <dialog
        ref={dialogRef}
        tabIndex={-1}
        className={styles.dialog}
        aria-labelledby="settings-title"
        // A click on the shade around the window closes it.
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className={styles.body}>
          <h2 id="settings-title" className={styles.title}>
            {t.settings}
          </h2>
          <LanguagePicker />
          <SettingChoice
            label={t.settingsTheme}
            value={theme}
            options={THEMES.map((id) => ({ id, label: t.themes[id] }))}
            onChange={onTheme}
          />
          <SettingChoice
            label={t.settingsListLayout}
            value={listLayout}
            options={LIST_LAYOUTS.map((id) => ({ id, label: t.listLayouts[id] }))}
            onChange={onListLayout}
          />
          <SettingChoice
            label={t.settingsBigScreen}
            hint={t.bigScreenHint}
            value={isBigScreen ? 'on' : 'off'}
            options={[
              { id: 'off', label: t.off },
              { id: 'on', label: t.on },
            ]}
            onChange={(id) => onBigScreen(id === 'on')}
          />
          <SettingChoice
            label={t.settingsResume}
            hint={t.resumeHint}
            value={resume}
            options={RESUME_CHOICES.map((id) => ({ id, label: t.resumeChoices[id] }))}
            onChange={onResume}
          />
          <div className={styles.footer}>
            <span />
            <button type="button" className={styles.close} onClick={close}>
              {t.close}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
