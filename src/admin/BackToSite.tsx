import type { ReactNode } from 'react';
import { isPlainClick } from '../isPlainClick';
import { closeOver } from '../siteAddress';

interface BackToSiteProps {
  /** How many steps in from the way into the admin area (AdminPlace). */
  depth?: number;
  className?: string;
  /** An icon in place of the words, which then name it. */
  children?: ReactNode;
  /** Words shown beside the icon, which its name must then hold too. */
  text?: string;
}

const LABEL = 'חזרה לאתר';

/** Back to the site as it was left, still playing; a new tab opens it anew. */
export function BackToSite({ depth = 0, className, children, text }: BackToSiteProps) {
  const name = text ? `${text}: ${LABEL}` : LABEL;
  return (
    <a
      className={className}
      href={import.meta.env.BASE_URL}
      aria-label={children ? name : undefined}
      title={children ? LABEL : undefined}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        closeOver(depth);
      }}
    >
      {children ?? LABEL}
      {text}
    </a>
  );
}
