import { useState } from 'react';
import { useI18n } from '../i18n/context';
import { LIST_LAYOUTS, type ListLayout } from '../listLayout';
import { RESUME_CHOICES, type ResumeChoice } from '../player/resumeSetting';
import { THEMES, type Theme } from '../theme';
import { Dialog } from './Dialog';
import { IconButton } from './IconButton';
import { GearIcon } from './icons';
import { LanguagePicker } from './LanguagePicker';
import { SettingChoice } from './SettingChoice';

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
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <IconButton label={t.settings} variant="ghost" onClick={() => setIsOpen(true)}>
        <GearIcon />
      </IconButton>

      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title={t.settings}>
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
      </Dialog>
    </>
  );
}
