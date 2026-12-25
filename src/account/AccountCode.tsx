import { CheckIcon, CopyIcon } from '../components/icons';
import { useCopied } from '../hooks/useCopied';
import { useI18n } from '../i18n/context';
import styles from './AccountMenu.module.css';

/** The code that names the account to the owner, copied by a press on it. */
export function AccountCode({ code }: { code: string }) {
  const { t } = useI18n();
  const [isCopied, copy] = useCopied();
  return (
    <button
      type="button"
      className={styles.code}
      title={isCopied ? t.accountCodeCopied : t.accountCodeCopy}
      onClick={() => void copy(code)}
    >
      <span>{isCopied ? t.accountCodeCopied : t.accountCode}</span> <bdi>{code}</bdi>
      {isCopied ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
}
