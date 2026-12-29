import { isPlainClick } from '../isPlainClick';
import { closeOver } from '../siteAddress';

/** Back to the site as it was left, still playing; a new tab opens it anew. */
export function BackToSite({ className }: { className?: string }) {
  return (
    <a
      className={className}
      href={import.meta.env.BASE_URL}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        closeOver();
      }}
    >
      חזרה לאתר
    </a>
  );
}
