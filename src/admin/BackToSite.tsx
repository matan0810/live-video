import { closeOver } from '../siteAddress';

/** Back to the site as it was left, still playing; a new tab opens it anew. */
export function BackToSite({ className }: { className?: string }) {
  return (
    <a
      className={className}
      href={import.meta.env.BASE_URL}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        closeOver();
      }}
    >
      חזרה לאתר
    </a>
  );
}
