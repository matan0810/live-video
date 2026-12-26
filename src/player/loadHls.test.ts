import { describe, expect, it } from 'vitest';
import { freshAddress } from './loadHls';

const SITE = 'https://site.example';
const FILE = `${SITE}/live-video/assets/hls-Ab_1.js`;

describe('freshAddress', () => {
  it('asks for the file the browser named, at an address it has not failed on', () => {
    const chrome = new TypeError(`Failed to fetch dynamically imported module: ${FILE}`);
    const firefox = new TypeError(`error loading dynamically imported module: ${FILE}`);
    expect(freshAddress(chrome, SITE, 1)).toBe(`${FILE}?again=1`);
    expect(freshAddress(firefox, SITE, 2)).toBe(`${FILE}?again=2`);
    // The second attempt failed too: its own addition is replaced, not added to.
    expect(freshAddress(new TypeError(`Failed: ${FILE}?again=1`), SITE, 2)).toBe(`${FILE}?again=2`);
  });

  it('leaves alone a message without an address, and any other site', () => {
    expect(freshAddress(new TypeError('Importing a module script failed.'), SITE, 1)).toBeNull();
    expect(freshAddress(new Error('https://other.example/a.js'), SITE, 1)).toBeNull();
    expect(freshAddress('https://site.example/a.js', SITE, 1)).toBeNull();
  });
});
