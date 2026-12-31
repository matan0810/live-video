import { useState } from 'react';
import { MESSAGE } from '../../shared/limits';
import type { MessageInput } from '../../shared/siteMessage';
import styles from './Admin.module.css';
import chips from './ChannelFilters.module.css';

interface MessageFormProps {
  isBusy: boolean;
  onShow: (input: MessageInput) => void;
}

const daysText = (days: number) => (days === 1 ? 'יום' : `${days} ימים`);

export function MessageForm({ isBusy, onShow }: MessageFormProps) {
  const [he, setHe] = useState('');
  const [en, setEn] = useState('');
  const [days, setDays] = useState<number>(MESSAGE.days[0]);
  return (
    <form
      className={styles.card}
      onSubmit={(event) => {
        event.preventDefault();
        onShow({ he, en: en.trim() || null, days });
      }}
    >
      <p className={styles.muted}>
        שורה אחת בראש האתר, עד {MESSAGE.chars} תווים. כל מבקר יכול לסגור אותה אצלו.
      </p>
      <label className={styles.field}>
        <span className={styles.label}>בעברית</span>
        <input
          className={styles.input}
          dir="auto"
          value={he}
          maxLength={MESSAGE.chars}
          required
          onChange={(event) => setHe(event.target.value)}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>באנגלית, לשאר השפות (לא חובה)</span>
        <input
          className={styles.input}
          lang="en"
          dir="auto"
          value={en}
          maxLength={MESSAGE.chars}
          onChange={(event) => setEn(event.target.value)}
        />
      </label>
      <div className={chips.chips} role="group" aria-label="לכמה זמן">
        {MESSAGE.days.map((choice) => (
          <button
            key={choice}
            type="button"
            className={chips.chip}
            aria-pressed={choice === days}
            onClick={() => setDays(choice)}
          >
            {daysText(choice)}
          </button>
        ))}
      </div>
      <div className={styles.actions}>
        <button type="submit" className={styles.primary} disabled={isBusy || !he.trim()}>
          הצגה באתר
        </button>
      </div>
    </form>
  );
}
