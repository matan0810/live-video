import { useCopied } from '../hooks/useCopied';
import { useI18n } from '../i18n/context';
import { IconButton } from './IconButton';
import { CheckIcon, ShareIcon } from './icons';

interface ShareButtonProps {
  title: string;
  url: string;
}

/** Opens the system share sheet where there is one, and copies the link otherwise. */
export function ShareButton({ title, url }: ShareButtonProps) {
  const { t } = useI18n();
  const [isCopied, copy] = useCopied();

  const share = async () => {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, url });
      } else {
        await copy(url);
      }
    } catch {
      // The viewer dismissed the share sheet.
    }
  };

  return (
    <IconButton label={isCopied ? t.linkCopied : t.share} onClick={() => void share()}>
      {isCopied ? <CheckIcon /> : <ShareIcon />}
    </IconButton>
  );
}
