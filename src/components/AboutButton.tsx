import { isAppleMobile } from '../device';
import { isInstalled, useInstallOffer } from '../install';
import { useAboutAddress } from '../hooks/useAboutAddress';
import { useI18n } from '../i18n/context';
import { Dialog } from './Dialog';
import { IconButton } from './IconButton';
import { InfoIcon } from './icons';
import { PrivacyLink } from './PrivacyLink';
import styles from './AboutButton.module.css';

/**
 * A small button in the header that opens a short welcome: what the site is, a few tips and
 * the keyboard shortcuts, at an address of its own. Out of the way for anyone who already knows the site.
 */
export function AboutButton() {
  const { t } = useI18n();
  const { isOpen, open, close } = useAboutAddress();
  const install = useInstallOffer();
  const showsInstall = !isInstalled() && (install !== null || isAppleMobile());

  return (
    <>
      <IconButton label={t.about} variant="ghost" onClick={open}>
        <InfoIcon />
      </IconButton>

      <Dialog
        isOpen={isOpen}
        onClose={close}
        title={
          <>
            <span className={styles.dot} aria-hidden="true" />
            {t.aboutTitle}
          </>
        }
      >
        <p className={styles.intro}>{t.aboutIntro}</p>
        <ul className={styles.tips}>
          {t.aboutTips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        {showsInstall && (
          <div className={styles.install}>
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
        <div className={styles.footer}>
          <span className={styles.version}>{t.aboutVersion(__APP_VERSION__)}</span>
          <PrivacyLink />
        </div>
      </Dialog>
    </>
  );
}
