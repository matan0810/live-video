import { useAccount } from '../account/context';
import { Dialog } from '../components/Dialog';
import { CaretIcon } from '../components/icons';
import { PrivacyLink } from '../privacy/PrivacyLink';
import { useIsAdminOpen } from '../hooks/useAddress';
import { useI18n } from '../i18n/context';
import { MyLinksRow } from '../sources/MyLinksRow';
import { LANGUAGE_LABELS, LANGUAGES } from '../i18n/strings';
import { LIST_LAYOUTS } from '../listLayout';
import { RESUME_CHOICES } from '../player/resumeSetting';
import { ABOUT_HASH, openOver } from '../siteAddress';
import { THEMES } from '../theme';
import { useSharedSettings } from './context';
import { SettingChoice } from './SettingChoice';
import styles from './Settings.module.css';
import { SettingSelect } from './SettingSelect';
import { SettingsGroup } from './SettingsGroup';
import { SettingSwitch } from './SettingSwitch';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The site's few settings, about and privacy, and last, quietly, deleting the account. Over the
 * admin area only the settings themselves: the rest opens over the site.
 */
export function SettingsDialog({ isOpen, onClose }: SettingsDialogProps) {
  const { t, language, setLanguage } = useI18n();
  const settings = useSharedSettings();
  const isInAdminArea = useIsAdminOpen();
  const { account, askToDelete } = useAccount();
  /** This window gives way to the next; about and privacy open over it instead. */
  const goTo = (open: () => void) => () => {
    onClose();
    open();
  };
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={t.settings}>
      <SettingsGroup title={t.settingsView}>
        <SettingSelect
          label={t.settingsLanguage}
          value={language}
          options={LANGUAGES.map((id) => ({ id, label: LANGUAGE_LABELS[id], lang: id }))}
          onChange={setLanguage}
        />
        <SettingChoice
          label={t.settingsTheme}
          value={settings.theme}
          options={THEMES.map((id) => ({ id, label: t.themes[id] }))}
          onChange={settings.onTheme}
        />
        <SettingChoice
          label={t.settingsListLayout}
          value={settings.listLayout}
          options={LIST_LAYOUTS.map((id) => ({ id, label: t.listLayouts[id] }))}
          onChange={settings.onListLayout}
        />
        <SettingSwitch
          label={t.settingsUnavailable}
          hint={t.unavailableHint}
          isOn={settings.showsUnavailable}
          onChange={settings.onShowsUnavailable}
        />
        <SettingSwitch
          label={t.settingsBigScreen}
          hint={t.bigScreenHint}
          isOn={settings.isBigScreen}
          onChange={settings.onBigScreen}
        />
      </SettingsGroup>
      <SettingsGroup title={t.settingsWatching}>
        <SettingSelect
          label={t.settingsResume}
          hint={t.resumeHint}
          value={settings.resume}
          options={RESUME_CHOICES.map((id) => ({ id, label: t.resumeChoices[id] }))}
          onChange={settings.onResume}
        />
        {account && !isInAdminArea && <MyLinksRow onCloseAll={onClose} />}
      </SettingsGroup>
      {!isInAdminArea && (
        <SettingsGroup title={t.brand}>
          <button type="button" className={styles.row} onClick={() => openOver(ABOUT_HASH)}>
            {t.about}
            <CaretIcon className={`${styles.end} ${styles.onward}`} />
          </button>
          <PrivacyLink className={styles.row} onCloseAll={onClose}>
            <CaretIcon className={`${styles.end} ${styles.onward}`} />
          </PrivacyLink>
        </SettingsGroup>
      )}
      {account && !isInAdminArea && (
        <button type="button" className={styles.delete} onClick={goTo(askToDelete)}>
          {t.deleteAccount}
        </button>
      )}
    </Dialog>
  );
}
