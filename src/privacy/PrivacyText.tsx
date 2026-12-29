import { Fragment, type ReactNode } from 'react';

/** The page's own ways around it, which lead nowhere in a window over the site. */
const isWayAround = (link: Element) => /^(#|\.\/)/.test(link.getAttribute('href') ?? '');

/** The words exactly as the page has them, in the few tags it uses; any other tag is dropped. */
function toReact(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (!(node instanceof Element)) return null;
  const children = [...node.childNodes].map(toReact);
  switch (node.localName) {
    case 'h2':
      return <h3 key={key}>{children}</h3>;
    case 'p':
      return <p key={key}>{children}</p>;
    case 'a': {
      if (isWayAround(node)) return null;
      const { lang, dir } = node instanceof HTMLElement ? node : { lang: '', dir: '' };
      return (
        <a
          key={key}
          href={node.getAttribute('href') ?? undefined}
          lang={lang || undefined}
          dir={dir || undefined}
          target="_blank"
          rel="noopener"
        >
          {children}
        </a>
      );
    }
    default:
      return <Fragment key={key}>{children}</Fragment>;
  }
}

/** One language of the page: Hebrew comes first in it, and English has a part of its own. */
export function PrivacyText({ page, isHebrew }: { page: Document; isHebrew: boolean }) {
  const part = page.querySelector(isHebrew ? 'main' : '#en');
  const blocks = [...(part?.children ?? [])].filter(({ localName }) => /^(h2|p)$/.test(localName));
  return blocks.map(toReact);
}
