import { isAppleMobile } from '../device';
import { isInstalled, useInstallOffer } from '../install';
import { useIsAboutOpen } from '../hooks/useAddress';
import { useI18n } from '../i18n/context';
import { closeOver } from '../siteAddress';
import { Dialog } from './Dialog';
import {
  FlagIcon,
  GridIcon,
  MoreIcon,
  PersonIcon,
  SeekIcon,
  ShareIcon,
  StarIcon,
  TvIcon,
} from './icons';
import styles from './AboutDialog.module.css';

/** Each tip beside the symbol of the button it is about, so that the button is known by sight. */
const TIPS = [
  ['star', <StarIcon key="star" isFilled={false} />],
  ['rewind', <SeekIcon key="rewind" direction="back" seconds={10} />],
  ['menu', <MoreIcon key="menu" />],
  ['grid', <GridIcon key="grid" />],
  ['flag', <FlagIcon key="flag" />],
  ['device', <PersonIcon key="device" />],
  ['remote', <TvIcon key="remote" />],
] as const;

/**
 * A short welcome: what the site is, a few tips and the keyboard shortcuts. Opened from the
 * settings, or by its own address.
 */
export function AboutDialog({ onCloseSettings }: { onCloseSettings?: () => void }) {
  const { t } = useI18n();
  const install = useInstallOffer();
  const showsInstall = !isInstalled() && (install !== null || isAppleMobile());

  return (
    <Dialog
      isOpen={useIsAboutOpen()}
      onClose={() => {
        closeOver();
        onCloseSettings?.();
      }}
      onBack={onCloseSettings && (() => closeOver())}
      title={
        <>
          <span className={styles.dot} aria-hidden="true" />
          {t.aboutTitle}
        </>
      }
    >
      <p className={styles.intro}>{t.aboutIntro}</p>
      <ul className={styles.tips}>
        {TIPS.map(([tip, symbol]) => (
          <li key={tip}>
            {symbol}
            {t.aboutTips[tip]}
          </li>
        ))}
      </ul>
      {showsInstall && (
        <div className={styles.install}>
          {!install && <ShareIcon />}
          <span>{install ? t.installHint : t.installHintApple}</span>
          {install && (
            <button type="button" className={styles.installButton} onClick={install}>
              {t.installButton}
            </button>
          )}
        </div>
      )}
      <section className={styles.shortcuts} aria-labelledby="shortcuts-title">
        <h3 id="shortcuts-title" className={styles.subtitle}>
          {t.shortcutsTitle}
        </h3>
        <dl className={styles.keys}>
          {t.shortcuts.map(([keys, action]) => (
            <div key={keys} className={styles.key}>
              <dt>
                <kbd dir="ltr">{keys}</kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </section>
      <span className={styles.version}>{t.aboutVersion(__APP_VERSION__)}</span>
    </Dialog>
  );
}
