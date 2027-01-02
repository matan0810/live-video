import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

/**
 * The size budget of the built site (`npm run size`, after a build; CI runs it): what a first
 * visit downloads and what the player and the admin area add, gzipped, in KB of 1,000 bytes.
 * Each limit is what was measured on 2026-12-26 (admin: 2027-01-02) and about a tenth more. Going over makes the
 * site slower for everyone, so raising one is a decision, said in the commit.
 */
const LIMITS = { firstJs: 170, firstCss: 15, player: 197, admin: 19, allJs: 451 };

const dist = new URL('../dist/', import.meta.url);
const page = readFileSync(new URL('index.html', dist), 'utf8');
const all = readdirSync(new URL('assets/', dist));
const first = all.filter((file) => page.includes(`/assets/${file}"`));

const total = (files: string[], pattern: RegExp) =>
  files
    .filter((file) => pattern.test(file))
    .map((file) => gzipSync(readFileSync(new URL(`assets/${file}`, dist))).length / 1000)
    .reduce((sum, size) => sum + size, 0);

const sizes: Record<keyof typeof LIMITS, number> = {
  firstJs: total(first, /\.js$/),
  firstCss: total(first, /\.css$/),
  player: total(all, /^hls-.*\.js$/),
  admin: total(all, /^AdminPage-.*\.js$/),
  allJs: total(all, /\.js$/),
};

let isOver = false;
for (const [name, limit] of Object.entries(LIMITS)) {
  const size = Object.entries(sizes).find(([key]) => key === name)?.[1] ?? 0;
  // Nothing found means a file was renamed and is not measured, not that it is light.
  const isWrong = size === 0 || size > limit;
  isOver ||= isWrong;
  console.log(
    `${isWrong ? 'OVER' : 'ok  '} ${name.padEnd(9)} ${size.toFixed(1).padStart(6)} KB of ${limit}`,
  );
}
if (isOver) {
  console.error('The built site is over its size budget (scripts/size.ts).');
  process.exit(1);
}
