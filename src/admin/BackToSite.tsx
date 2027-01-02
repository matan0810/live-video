import type { ReactNode } from 'react';
import { isPlainClick } from '../isPlainClick';
import { closeOver } from '../siteAddress';

interface BackToSiteProps {
  /** How many steps in from the way into the admin area (AdminPlace). */
  depth?: number;
  className?: string;
  /** An icon in place of the words, which then name it. */
  children?: ReactNode;
}

const LABEL = 'חזרה לאתר';

/** Back to the site as it was left, still playing; a new tab opens it anew. */
export function BackToSite({ depth = 0, className, children }: BackToSiteProps) {
  return (
    <a
      className={className}
      href={import.meta.env.BASE_URL}
      aria-label={children ? LABEL : undefined}
      title={children ? LABEL : undefined}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        closeOver(depth);
      }}
    >
      {children ?? LABEL}
    </a>
  );
}
