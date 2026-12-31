import { useEffect, useState } from 'react';
import { Dialog } from '../components/Dialog';
import { useI18n } from '../i18n/context';
import styles from './Privacy.module.css';
import { loadPrivacyPage, PRIVACY_PAGE } from './privacyPage';
import { PrivacyText } from './PrivacyText';

function PrivacyBody() {
  const { t, language } = useI18n();
  const [page, setPage] = useState<Document | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    let isCancelled = false;
    loadPrivacyPage()
      .then((loaded) => !isCancelled && setPage(loaded))
      .catch(() => !isCancelled && setHasFailed(true));
    return () => {
      isCancelled = true;
    };
  }, []);

  const isHebrew = language === 'he';
  if (page) {
    return (
      <div className={styles.text} lang={isHebrew ? 'he' : 'en'} dir={isHebrew ? 'rtl' : 'ltr'}>
        <PrivacyText page={page} isHebrew={isHebrew} />
      </div>
    );
  }
  if (!hasFailed) return <p role="status">{t.privacyLoading}</p>;
  return (
    <p role="alert">
      {t.privacyFailed}{' '}
      <a className={styles.inline} href={PRIVACY_PAGE} target="_blank" rel="noopener">
        {t.privacyOpenPage}
      </a>
    </p>
  );
}

/** The privacy page's text over the site, so that reading it stops nothing. */
export function PrivacyDialog({
  isOpen,
  onClose,
  onBack,
}: {
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
}) {
  const { t } = useI18n();
  return (
    <Dialog isOpen={isOpen} onClose={onClose} onBack={onBack} title={t.privacyTitle}>
      <PrivacyBody />
    </Dialog>
  );
}
