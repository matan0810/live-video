import { describe, expect, it } from 'vitest';
import { xmlAttribute, xmlText } from './xmlText';

describe('xmlText', () => {
  it('reads plain, encoded and CDATA text', () => {
    expect(xmlText('<a><title>שיר</title></a>', 'title')).toBe('שיר');
    expect(xmlText('<title>Q&amp;A &#8211; &#x5d0;</title>', 'title')).toBe('Q&A – א');
    expect(xmlText('<title><![CDATA[A & B]]></title>', 'title')).toBe('A & B');
  });

  it('is empty for a missing or empty field, and is not fooled by a longer tag name', () => {
    expect(xmlText('<a />', 'title')).toBe('');
    expect(xmlText('<titleName>x</titleName>', 'title')).toBe('');
  });

  it('drops characters that reorder text, and leaves an impossible character alone', () => {
    expect(xmlText('<t>a\u202Eb</t>', 't')).toBe('a b');
    expect(xmlText('<t>&#99999999;</t>', 't')).toBe('&#99999999;');
  });

  it('reads an attribute', () => {
    const xml = '<enclosure url="https://a.example/x.mp3?a=1&amp;b=2" type="audio/mpeg" />';
    expect(xmlAttribute(xml, 'enclosure', 'url')).toBe('https://a.example/x.mp3?a=1&b=2');
    expect(xmlAttribute(xml, 'enclosure', 'length')).toBe('');
  });
});
