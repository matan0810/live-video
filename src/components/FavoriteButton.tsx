import { useI18n } from '../i18n/context';
import { IconButton } from './IconButton';
import { StarIcon } from './icons';
import styles from './FavoriteButton.module.css';

interface FavoriteButtonProps {
  name: string;
  isFavorite: boolean;
  onToggle: () => void;
  variant?: 'outlined' | 'ghost';
}

/** The star that keeps a channel at the top of the list: amber once marked. */
export function FavoriteButton({ name, isFavorite, onToggle, variant }: FavoriteButtonProps) {
  const { t } = useI18n();
  return (
    <IconButton
      variant={variant}
      className={styles.star}
      label={isFavorite ? t.removeFavorite(name) : t.addFavorite(name)}
      isPressed={isFavorite}
      onClick={onToggle}
    >
      <StarIcon isFilled={isFavorite} />
    </IconButton>
  );
}
