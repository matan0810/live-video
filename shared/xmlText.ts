import { withoutUnsafeCharacters } from './cleanText.ts';

/**
 * Reading a few plain fields out of XML from outside, as text. No XML parser: the browser's
 * takes a string only past Trusted Types, and the Worker has none.
 */
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** The largest code point there is; anything above it is not a character. */
const MAX_CODE_POINT = 0x10ffff;

function decodeEntities(text: string) {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, decimal, name) => {
    if (name) return ENTITIES[String(name).toLowerCase()] ?? whole;
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    return code <= MAX_CODE_POINT ? String.fromCodePoint(code) : whole;
  });
}

/** The text of the first `<tag>` in the XML, decoded and cleaned; empty when it has none. */
export function xmlText(xml: string, tag: string): string {
  const raw = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(xml)?.[1] ?? '';
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw)?.[1];
  return withoutUnsafeCharacters(cdata ?? decodeEntities(raw));
}

/** An attribute of the first `<tag>`, decoded; empty when it has none. */
export function xmlAttribute(xml: string, tag: string, attribute: string): string {
  const element = new RegExp(`<${tag}\\s[^>]*>`).exec(xml)?.[0] ?? '';
  return decodeEntities(new RegExp(`\\s${attribute}="([^"]*)"`).exec(element)?.[1] ?? '');
}
