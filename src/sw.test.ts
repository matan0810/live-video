// What the service worker (public/sw.js) does with the origin's caches, run in a sandbox: the
// owner's other sites share the origin, and their saved copies are not this site's to touch.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { expect, it } from 'vitest';

type Handler = (event: { waitUntil: (work: Promise<unknown>) => void }) => void;

it("deletes this site's old copies when a new one takes over, and never another site's", async () => {
  const names = ['onair-v0', 'onair-v1', 'hall-of-fame-v2', 'bingo-v3'];
  const handlers: Record<string, Handler> = {};
  const self = {
    registration: { scope: 'https://site.test/live-video/' },
    addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
    clients: { claim: async () => undefined },
  };
  const caches = {
    keys: async () => [...names],
    delete: async (name: string) => names.splice(names.indexOf(name), 1).length > 0,
  };
  const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  vm.runInNewContext(source, { self, caches, URL });
  let done: Promise<unknown> = Promise.resolve();
  handlers.activate?.({ waitUntil: (work) => (done = work) });
  await done;
  expect(names).toEqual(['onair-v1', 'hall-of-fame-v2', 'bingo-v3']);
});
