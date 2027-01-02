// Browser test with a simulated live stream and a simulated Worker, for what smoke.mjs cannot
// reach: playback that is paused, lost and found again, signing out, and saving in the admin
// area. It builds the site for itself, with an API address that only exists here.
//
//   npm run e2e:live
//
// The stream is silence: MP3 frames in HLS segments, made here, so no media file is kept.

import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const SEGMENT_SECONDS = 2;
const WINDOW_SEGMENTS = 45;
const STARTED_AT = Date.now();
/** One frame of silence: MPEG-1 layer III, 128 kbit/s, 44.1 kHz, stereo. */
const FRAME = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x00]), Buffer.alloc(413)]);
const SEGMENT = Buffer.concat(
  Array.from({ length: Math.round((SEGMENT_SECONDS * 44_100) / 1152) }, () => FRAME),
);

function playlist() {
  const last = 100 + Math.floor((Date.now() - STARTED_AT) / 1000 / SEGMENT_SECONDS);
  const first = last - WINDOW_SEGMENTS;
  const segments = Array.from(
    { length: WINDOW_SEGMENTS },
    (_, index) => `#EXTINF:${SEGMENT_SECONDS}.0,\n${first + index}.mp3`,
  );
  return [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    `#EXT-X-TARGETDURATION:${SEGMENT_SECONDS + 1}`,
    `#EXT-X-MEDIA-SEQUENCE:${first}`,
    ...segments,
  ].join('\n');
}

const channel = (id, name, group = 'israel') => ({
  id,
  name,
  short: id,
  group,
  sources: [`https://stream.example/${id}/live.m3u8`],
});
const CHANNELS = [
  channel('one', 'ערוץ ראשון'),
  channel('two', 'ערוץ שני'),
  channel('fm', 'תחנת רדיו', 'radio-national'),
];
const SAVED_AT = '2026-12-01T00:00:00.000Z';
const ACCOUNT = { token: 't'.repeat(43), name: 'Dana', code: 'aaaa-bbbb-cccc', isAdmin: true };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*',
};

/** A promise and the function that settles it, for answers the test holds back. */
function gate() {
  let open;
  const opened = new Promise((resolve) => (open = resolve));
  return { opened, open };
}

/** Waits for something on the test's own side. */
async function waitUntil(isDone) {
  const deadline = Date.now() + 10_000;
  while (!isDone()) {
    if (Date.now() > deadline) throw new Error('Waited too long');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

async function main() {
  const outDir = await mkdtemp(join(tmpdir(), 'onair-live-'));
  process.env.VITE_API_URL = 'https://api.example';
  await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } });
  const server = await preview({ build: { outDir }, preview: { port: 0 }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  const problems = [];

  /** A visit, with `stored` already in the browser, and a server the test can change. */
  const visit = async (name, stored = {}, settings = {}) => {
    const world = {
      isStreamDown: false,
      streamRequests: 0,
      /** What was asked of the streams' host, and a stream there that is down alone. */
      streamPaths: [],
      downPath: null,
      sources: { overrides: {}, providerUrl: null, providerToken: null },
      /** What the person's own server answers, and the keys it was asked with. */
      provided: null,
      providerKeys: [],
      isProviderDown: false,
      list: { channels: CHANNELS, savedAt: SAVED_AT },
      beforeList: null,
      beforeAccount: null,
      beforeReports: null,
      beforeSave: null,
      saves: [],
      /** The pages the link finder was asked about. */
      extracted: [],
      bases: [],
      uses: [],
      message: null,
      reports: [],
      ...settings,
    };
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      locale: 'he-IL',
      serviceWorkers: 'block',
    });
    await context.route(
      (target) => target.hostname !== 'localhost',
      async (route) => {
        const request = route.request();
        const target = new URL(request.url());
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
        if (target.host === 'stream.example') {
          world.streamRequests += 1;
          world.streamPaths.push(target.pathname);
          if (world.isStreamDown || target.pathname === world.downPath)
            return route.fulfill({ status: world.downStatus ?? 503, headers: CORS });
          return target.pathname.endsWith('.m3u8')
            ? route.fulfill({ body: playlist(), headers: CORS })
            : route.fulfill({ body: SEGMENT, headers: { ...CORS, 'Content-Type': 'audio/mpeg' } });
        }
        const answer = (json, status = 200) => route.fulfill({ status, json, headers: CORS });
        if (target.host === 'own-server.example') {
          world.providerKeys.push(request.headers().authorization);
          if (world.isProviderDown) return route.abort();
          return world.provided ? answer(world.provided) : answer({}, 401);
        }
        switch (target.pathname) {
          case '/channels':
            await world.beforeList?.opened;
            return answer(world.list);
          case '/me':
            await world.beforeAccount?.opened;
            return answer({ code: ACCOUNT.code, isAdmin: true });
          case '/me/sources':
            if (request.method() === 'PUT') world.sources = request.postDataJSON();
            return answer(world.sources);
          case '/admin/reports':
            await world.beforeReports?.opened;
            return answer({ reports: world.reports });
          case '/admin/reports/r1':
            world.reports = [];
            return answer({ reports: [] });
          case '/admin/log':
            return answer({ log: [] });
          case '/admin/channels':
            world.saves.push(request.postDataJSON().channels);
            world.bases.push(request.postDataJSON().base);
            await world.beforeSave?.opened;
            if (world.saveStatus) return answer({}, world.saveStatus);
            world.list = { channels: world.saves.at(-1), savedAt: new Date().toISOString() };
            return answer(world.list);
          case '/message':
            return answer({ message: world.message });
          case '/admin/message': {
            const sent = request.method() === 'PUT' ? request.postDataJSON() : null;
            world.message = sent && { he: sent.he, en: sent.en, until: Date.now() + 86_400_000 };
            return answer({ message: world.message });
          }
          case '/uses':
            world.uses.push(request.postData());
            return route.fulfill({ status: 204, headers: CORS });
          case '/reports':
            return route.fulfill({
              status: 429,
              json: {},
              headers: {
                ...CORS,
                'Access-Control-Expose-Headers': 'Retry-After',
                'Retry-After': String(world.retryAfter),
              },
            });
          case '/admin/extract':
            world.extracted.push(request.postDataJSON().url);
            return answer({
              links: [{ url: 'https://stream.example/found.m3u8', source: 'page' }],
              browser: 'used',
              pagesScanned: 1,
            });
          // The public directory of streams.
          case '/api/streams.json':
            return answer([
              {
                channel: 'Demo.il',
                title: 'Demo TV',
                url: 'https://stream.example/demo.m3u8',
                labels: ['Geo-blocked'],
              },
            ]);
          case '/admin/link-status':
            return answer({ status: null });
          default:
            return answer({}, 404);
        }
      },
    );
    await context.addInitScript((entries) => {
      if (!sessionStorage.getItem('isPrepared')) {
        sessionStorage.setItem('isPrepared', 'yes');
        for (const [key, value] of Object.entries(entries))
          localStorage.setItem(`live-video:${key}`, JSON.stringify(value));
      }
      // Once a test asks for it, long waits (retry back-off) pass a hundred times faster. Not the
      // 20 seconds a source has to start (START_TIMEOUT_MS): a slow machine needs them.
      const wait = window.setTimeout.bind(window);
      // The player's waits for a server that refuses are noted, and pass faster still.
      const refusedWaits = [60_000, 300_000, 900_000];
      window.__longWaits = [];
      window.setTimeout = (run, ms, ...rest) => {
        if (!window.isHurried || ms < 1000 || ms === 20_000) return wait(run, ms, ...rest);
        if (!refusedWaits.includes(ms)) return wait(run, ms / 100, ...rest);
        window.__longWaits.push(ms);
        return wait(run, ms / 1000, ...rest);
      };
    }, stored);
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (error) => problems.push(`${name}: ${error.message}`));
    return { page, world, close: () => context.close() };
  };

  const adminNav = (page) => page.getByRole('navigation', { name: 'מסך אדמין' });
  const openTab = (page, name) => adminNav(page).getByRole('button', { name }).click();
  const nameField = (page) => page.getByLabel('שם', { exact: true });
  /** Opens a channel of the admin's list, by its place in it. */
  const editChannel = async (page, nth = 0) => {
    await openTab(page, 'ערוצים');
    await page.getByRole('main').getByRole('listitem').nth(nth).getByRole('button').click();
    await nameField(page).waitFor();
  };

  const isPlaying = (page) =>
    page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && !video.paused && video.currentTime > 0 && video.readyState >= 3;
    });
  /** From here on, counts in `window.__stops` whether the player stops or starts over. */
  const countStops = (page) =>
    page.evaluate(() => {
      window.__stops = 0;
      for (const event of ['pause', 'emptied'])
        document.querySelector('video').addEventListener(event, () => (window.__stops += 1));
    });
  const openSettings = async (page) => {
    await page.getByRole('button', { name: 'הגדרות', exact: true }).click();
  };
  /** Opens the site, which waits, and presses play. */
  const openAndPlay = async (page) => {
    await page.goto(url);
    await page.getByRole('button', { name: /^הפעלת/ }).click();
    await isPlaying(page);
  };
  const isPaused = (page) => page.evaluate(() => document.querySelector('video').paused);
  const pause = (page) => page.evaluate(() => document.querySelector('video').pause());
  const hurry = (page) => page.evaluate(() => (window.isHurried = true));
  const failed = (page) => page.getByRole('alert').getByText('לא זמין כרגע').waitFor();
  /** The stream answered again after an error: the message is gone. */
  const recovered = (page) =>
    page.waitForFunction(
      () =>
        !document.querySelector('[role="alert"]') && document.querySelector('video').readyState > 1,
    );

  const tests = {
    'opening the site plays nothing until it is asked to': async (name) => {
      const start = (page) => page.getByRole('button', { name: 'הפעלת ערוץ ראשון' });
      const row = (page) => page.locator('aside').getByRole('button', { name: 'ערוץ ראשון' });
      const ways = {
        'the button': (page) => start(page).click(),
        'a double click': (page) => start(page).dblclick(),
        Space: (page) => page.keyboard.press('Space'),
        'the picture': (page) => page.mouse.click(700, 150),
        'the list': (page) => row(page).first().click(),
      };
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      for (const [way, press] of Object.entries(ways)) {
        // Every time: the first visit, and each return to the site.
        await page.goto(`${url}privacy.html`);
        await page.waitForLoadState('networkidle');
        world.streamRequests = 0;
        await page.goto(url);
        await start(page).waitFor();
        await page.waitForLoadState('networkidle');
        assert.equal(world.streamRequests, 0, `${way}: nothing is loaded before`);
        assert.equal(await isPaused(page), true);
        assert.equal(await page.getByText('מנגן עכשיו').count(), 0, 'and nothing says it plays');
        await press(page);
        await isPlaying(page);
        await start(page).waitFor({ state: 'detached' });
        await page.getByText('מנגן עכשיו').waitFor();
        assert.equal(await page.evaluate(() => document.querySelector('video').muted), false);
      }
      // From then on a channel picked plays at once.
      await page.locator('aside').getByRole('button', { name: 'ערוץ שני' }).first().click();
      await isPlaying(page);
      await close();
    },
    'radio, a shared link and TV mode wait too': async (name) => {
      const visits = [
        [{ 'active-channel': 'fm' }, '', (page) => page.keyboard.press('Space')],
        [{}, '?ch=one', (page) => page.keyboard.press('Space')],
        // The button is ready for the remote's OK.
        [
          { 'active-channel': 'one', 'big-screen': true },
          '',
          (page) => page.keyboard.press('Enter'),
        ],
      ];
      for (const [stored, query, press] of visits) {
        const { page, world, close } = await visit(name, stored);
        await page.goto(`${url}${query}`);
        await page.getByRole('button', { name: /^הפעלת/ }).waitFor();
        await page.waitForLoadState('networkidle');
        assert.equal(world.streamRequests, 0);
        await press(page);
        await isPlaying(page);
        await close();
      }
    },
    'several channels wait together, and one press plays them all': async (name) => {
      const { page, world, close } = await visit(name, {
        'active-channel': 'one',
        'multi-view': { channelIds: ['one', 'two'], focusedId: 'two' },
      });
      await page.goto(url);
      const start = page.getByRole('button', { name: 'הפעלת כל הערוצים' });
      await start.waitFor();
      await page.waitForLoadState('networkidle');
      assert.equal(world.streamRequests, 0);
      await start.click();
      await page.waitForFunction(() => {
        const videos = [...document.querySelectorAll('video')];
        return videos.length === 2 && videos.every((one) => !one.paused && one.currentTime > 0);
      });
      const muted = await page.evaluate(() =>
        [...document.querySelectorAll('video')].map((one) => one.muted),
      );
      assert.deepEqual(muted, [true, false], 'only the chosen one is heard');
      await close();
    },
    'a paused channel that fails and returns stays paused': async (name) => {
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      await pause(page);
      world.isStreamDown = true;
      await hurry(page);
      await failed(page);
      world.isStreamDown = false;
      await recovered(page);
      assert.equal(await isPaused(page), true, 'nobody pressed play');
      await page.keyboard.press('Space');
      await isPlaying(page);
      await close();
    },
    'a playing channel that fails and returns plays on': async (name) => {
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      world.isStreamDown = true;
      await hurry(page);
      await failed(page);
      world.isStreamDown = false;
      await isPlaying(page);
      await close();
    },
    'a guest is offered no link of their own': async (name) => {
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      world.isStreamDown = true;
      await hurry(page);
      await failed(page);
      assert.equal(await page.getByRole('button', { name: 'הוספת קישור משלי' }).count(), 0);
      await openSettings(page);
      assert.equal(await page.getByRole('button', { name: 'הקישורים שלי' }).count(), 0);
      await close();
    },
    "a link of one's own plays first, and the site's when it does not": async (name) => {
      const stored = { 'active-channel': 'one', account: ACCOUNT };
      const { page, world, close } = await visit(name, stored);
      const link = page.getByLabel('כתובת (https)');
      const save = page.getByRole('button', { name: 'שמירה', exact: true });
      const openLinks = async () => {
        await openSettings(page);
        await page.getByRole('button', { name: 'הקישורים שלי' }).click();
      };
      const pick = page.getByLabel('קישור לערוץ');
      const listed = page.getByRole('dialog').getByRole('listitem').getByRole('button');
      const asked = (path) => waitUntil(() => world.streamPaths.includes(path));
      await openAndPlay(page);
      const inPlayer = page.getByRole('region', { name: 'נגן' });
      await inPlayer.getByRole('button', { name: 'שיתוף הערוץ' }).waitFor();
      assert.equal(await inPlayer.getByRole('button', { name: /קישור/ }).count(), 0);
      await openLinks();
      assert.equal(await listed.count(), 0);
      await page.getByRole('button', { name: 'קישור לערוץ' }).click();
      await pick.selectOption({ label: 'ערוץ ראשון' });
      await link.fill('http://stream.example/own/live.m3u8');
      await save.click();
      await page.getByRole('alert').getByText('https מלאה').waitFor();
      await link.fill('https://stream.example/own/live.m3u8');
      await save.click();
      await link.waitFor({ state: 'detached' });
      assert.deepEqual(world.sources.overrides, { one: ['https://stream.example/own/live.m3u8'] });
      // It is listed there, and no longer among those to choose.
      await listed.filter({ hasText: 'ערוץ ראשון' }).waitFor();
      await page.getByRole('button', { name: 'הוספה', exact: true }).click();
      await page.getByRole('button', { name: 'קישור לערוץ' }).click();
      assert.equal(await pick.locator('option', { hasText: 'ערוץ ראשון' }).count(), 0);
      assert.equal(await pick.locator('option', { hasText: 'תחנת רדיו' }).count(), 1);
      await asked('/own/live.m3u8');
      await isPlaying(page);
      const stored1 = await page.evaluate(() => JSON.stringify({ ...localStorage }));
      assert.ok(!stored1.includes('/own/'), 'it is kept in the account, not in the browser');

      // On the next visit it does not work, and the site's own link plays.
      world.downPath = '/own/live.m3u8';
      world.streamPaths = [];
      await openAndPlay(page);
      await waitUntil(() => {
        const [own, site] = ['own', 'one'].map((id) => `/${id}/live.m3u8`);
        const at = world.streamPaths.indexOf(own);
        return at >= 0 && world.streamPaths.lastIndexOf(site) > at;
      });
      await isPlaying(page);
      await openLinks();
      await listed.first().click();
      assert.equal(await link.inputValue(), 'https://stream.example/own/live.m3u8');
      // The bin asks before it takes the link off.
      await page.getByRole('button', { name: 'הסרה', exact: true }).click();
      await page.getByRole('button', { name: 'למחוק?' }).click();
      await link.waitFor({ state: 'detached' });
      assert.deepEqual(world.sources.overrides, {});
      assert.equal(await listed.count(), 0);
      await close();
    },
    'the message and its buttons fit the smallest phones, in every language': async (name) => {
      const own = { overrides: { one: ['https://stream.example/own/live.m3u8'] } };
      const visits = ['he', 'en', 'ru', 'fr'].flatMap((language) => [
        [language, {}],
        [language, { sources: { ...own, providerUrl: null, providerToken: null } }],
        [language, { downStatus: 403 }],
      ]);
      const check = async ([language, settings]) => {
        const stored = { 'active-channel': 'one', account: ACCOUNT, language };
        const { page, close } = await visit(name, stored, { isStreamDown: true, ...settings });
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(url);
        await page.locator('section button:has(svg)').first().click();
        await page.getByRole('alert').getByRole('button').nth(1).waitFor();
        for (const width of [320, 360, 390]) {
          await page.setViewportSize({ width, height: 640 });
          const hidden = await page.getByRole('alert').evaluate((alert) => {
            const picture = alert.getBoundingClientRect();
            const isOut = (part) => {
              const { top, bottom, left, right } = part.getBoundingClientRect();
              if (top === bottom) return false;
              if (top < picture.top || bottom > picture.bottom) return true;
              if (part.tagName !== 'BUTTON') return false;
              // What a finger would meet at either end of it.
              return [left + 20, right - 20].some(
                (x) => !part.contains(document.elementFromPoint(x, (top + bottom) / 2)),
              );
            };
            const parts = alert.querySelectorAll('strong, span, button');
            return [...parts].filter(isOut).map((part) => part.textContent);
          });
          assert.deepEqual(hidden, [], `${language}, ${width}px, ${JSON.stringify(settings)}`);
        }
        await close();
      };
      for (const one of visits) await check(one);
    },
    'the window of a link stays open while the player tries again': async (name) => {
      const stored = { 'active-channel': 'one', account: ACCOUNT };
      const { page, world, close } = await visit(name, stored);
      await openAndPlay(page);
      world.isStreamDown = true;
      await hurry(page);
      await failed(page);
      // Told directly: the message comes and goes too fast here for a pointer.
      await page.getByRole('button', { name: 'הוספת קישור משלי' }).dispatchEvent('click');
      const link = page.getByLabel('כתובת (https)');
      await link.fill('https://str');
      world.isStreamDown = false;
      await recovered(page);
      assert.equal(await link.inputValue(), 'https://str');
      await close();
    },
    "a person's own server gives links, in memory only and for their time": async (name) => {
      const hidden = { ...channel('hidden', 'ערוץ בלי קישור'), sources: [] };
      const list = { channels: [...CHANNELS, hidden], savedAt: SAVED_AT };
      const stored = { 'active-channel': 'one', account: ACCOUNT };
      const { page, world, close } = await visit(name, stored, { list });
      const given = (minutes) => ({
        expiresAt: new Date(Date.now() + minutes * 60_000).toISOString(),
        overrides: { hidden: ['https://stream.example/given/live.m3u8'] },
      });
      const row = page.locator('aside').getByRole('button', { name: 'ערוץ בלי קישור' }).first();
      const press = (label) => page.getByRole('button', { name: label, exact: true }).click();
      await openAndPlay(page);
      await countStops(page);
      await openSettings(page);
      await page.getByRole('button', { name: 'הקישורים שלי' }).click();
      await page.getByRole('button', { name: 'שרת', exact: true }).click();
      await page.getByLabel('כתובת השרת (https)').fill('https://own-server.example/tv/');
      await press('חיבור');
      await page.getByText('צריך להזין מפתח גישה').waitFor();
      await page.getByLabel('מפתח גישה').fill('a-key');
      await press('חיבור');
      await page.getByText('המפתח לא התקבל').waitFor();
      assert.equal(world.sources.providerUrl, 'https://own-server.example/tv');
      world.provided = given(60);
      await press('רענון');
      await page.getByRole('img', { name: 'מחובר' }).waitFor();
      assert.deepEqual([...new Set(world.providerKeys)], ['Bearer a-key']);
      await page.getByRole('region', { name: 'שרת' }).getByText('ערוץ בלי קישור').waitFor();
      assert.equal(await page.getByLabel('מפתח גישה').count(), 0, 'the fields are folded');
      await page.getByRole('button', { name: /own-server\.example/ }).click();
      assert.equal(await page.getByLabel('מפתח גישה').inputValue(), '', 'the key is not shown');
      // To another server the kept key is not sent: it asks for a new one.
      await page.getByLabel('כתובת השרת (https)').fill('https://another.example');
      await press('שמירה');
      await page.getByText('צריך להזין מפתח גישה').waitFor();
      assert.equal(world.sources.providerUrl, 'https://own-server.example/tv');
      // The X closes the settings under it too.
      const shut = page.getByRole('dialog', { name: 'הקישורים שלי' });
      await shut.getByRole('button', { name: 'סגירה' }).click();
      await row.waitFor();
      assert.equal(await page.evaluate(() => window.__stops), 0, 'what played went on');
      await row.click();
      await waitUntil(() => world.streamPaths.includes('/given/live.m3u8'));
      await isPlaying(page);
      const kept = await page.evaluate(() => JSON.stringify({ ...localStorage }));
      assert.ok(!/a-key|own-server|given/.test(kept), 'nothing of it is kept in the browser');

      // Taking it off asks twice.
      await page.goto(url);
      await openSettings(page);
      await page.getByRole('button', { name: 'הקישורים שלי' }).click();
      await page.getByRole('button', { name: /own-server\.example/ }).click();
      await press('הסרה');
      assert.notEqual(world.sources.providerUrl, null);
      await press('למחוק?');
      await page.getByRole('button', { name: 'שרת', exact: true }).waitFor();
      assert.equal(world.sources.providerUrl, null);
      world.sources = {
        ...world.sources,
        providerUrl: 'https://own-server.example/tv',
        providerToken: 'a-key',
      };

      // On the next visit it is asked by itself, and again a minute later, as its links end.
      world.provided = given(1);
      await page.evaluate(() => localStorage.setItem('live-video:active-channel', '"one"'));
      await page.addInitScript(() => (window.isHurried = true));
      await page.goto(url);
      await row.waitFor();
      const asked = world.providerKeys.length;
      world.isProviderDown = true;
      await row.waitFor({ state: 'detached' });
      await waitUntil(() => world.providerKeys.length > asked);
      world.provided = given(60);
      world.isProviderDown = false;
      await row.waitFor();
      await close();
    },
    "a personal server's links are renewed on coming back, and what plays goes on": async (
      name,
    ) => {
      const hidden = { ...channel('hidden', 'ערוץ בלי קישור'), sources: [] };
      const given = (path, hours) => ({
        expiresAt: new Date(Date.now() + hours * 3_600_000).toISOString(),
        overrides: { hidden: [`https://stream.example/${path}/live.m3u8`] },
      });
      const { page, world, close } = await visit(
        name,
        { 'active-channel': 'hidden', account: ACCOUNT },
        {
          list: { channels: [...CHANNELS, hidden], savedAt: SAVED_AT },
          sources: { overrides: {}, providerUrl: 'https://own-server.example', providerToken: 'k' },
          provided: given('given', 6),
        },
      );
      /** The phone was away for so long, its timers stopped. */
      const comeBackAfter = (hours) =>
        page.evaluate((ms) => {
          window.__now ??= Date.now.bind(Date);
          Date.now = () => window.__now() + ms;
          document.dispatchEvent(new Event('visibilitychange'));
        }, hours * 3_600_000);
      const loads = (path) => world.streamPaths.filter((one) => one.startsWith(`/${path}/`)).length;
      await openAndPlay(page);
      await countStops(page);
      await comeBackAfter(1);
      assert.equal(world.providerKeys.length, 1, 'links that hold are not asked for again');

      world.provided = given('renewed', 13);
      await comeBackAfter(7);
      await waitUntil(() => world.providerKeys.length === 2);
      const before = loads('given');
      await waitUntil(() => loads('given') > before + 1);
      assert.equal(await page.evaluate(() => window.__stops), 0, 'what played went on');
      assert.equal(loads('renewed'), 0);
      world.downPath = '/given/live.m3u8';
      await waitUntil(() => loads('renewed') > 0);
      await isPlaying(page);

      // It does not answer: it is asked again further apart, however often the viewer comes back.
      world.isProviderDown = true;
      await comeBackAfter(20);
      await waitUntil(() => world.providerKeys.length === 3);
      for (let count = 0; count < 3; count += 1) await comeBackAfter(20);
      const later = loads('renewed');
      await waitUntil(() => loads('renewed') > later);
      assert.equal(world.providerKeys.length, 3);
      assert.ok(!(await isPaused(page)), 'it plays on while it can');
      await close();
    },
    'a server that refuses is not asked again and again': async (name) => {
      for (const downStatus of [401, 403, 429]) {
        const { page, world, close } = await visit(name, { 'active-channel': 'one' });
        world.downStatus = downStatus;
        await openAndPlay(page);
        world.isStreamDown = true;
        await hurry(page);
        await page.getByRole('alert').getByText('מסרב כרגע').waitFor();
        // It is tried three more times, further apart, and then it is left alone.
        const waits = () => page.evaluate(() => window.__longWaits);
        await page.waitForFunction(() => window.__longWaits.length === 3);
        const asked = world.streamRequests;
        await waitUntil(() => world.streamRequests > asked);
        await page.getByRole('alert').getByText('מסרב כרגע').waitFor();
        assert.deepEqual(await waits(), [60_000, 300_000, 900_000], `after HTTP ${downStatus}`);
        world.isStreamDown = false;
        await page.getByRole('button', { name: 'נסה שוב עכשיו' }).click();
        await isPlaying(page);
        await close();
      }
    },
    'the player library that did not load is asked for again': async (name) => {
      const { page, close } = await visit(name);
      let isBlocked = true;
      await page.route(/assets\/hls[^/]*\.js/, (route) =>
        isBlocked ? route.abort() : route.continue(),
      );
      await page.goto(url);
      await page.locator('aside').getByRole('button', { name: 'ערוץ ראשון' }).first().click();
      await failed(page);
      isBlocked = false;
      await page.getByRole('button', { name: 'נסה שוב עכשיו' }).click();
      await isPlaying(page);
      await close();
    },
    'an edited list does not restart the channel being watched': async (name) => {
      const beforeList = gate();
      const list = {
        channels: CHANNELS.map((one) => (one.id === 'two' ? { ...one, name: 'שם חדש' } : one)),
        savedAt: '2026-12-02T00:00:00.000Z',
      };
      const { page, close } = await visit(
        name,
        { 'active-channel': 'one', 'channel-list': { channels: CHANNELS, savedAt: SAVED_AT } },
        { beforeList, list },
      );
      await openAndPlay(page);
      await page.evaluate(() => {
        window.restarts = 0;
        document.querySelector('video').addEventListener('emptied', () => (window.restarts += 1));
      });
      beforeList.open();
      await page.locator('aside').getByRole('button', { name: 'שם חדש' }).first().waitFor();
      await isPlaying(page);
      assert.equal(await page.evaluate(() => window.restarts), 0);
      await close();
    },
    'a skip is shown after a visit to the radio': async (name) => {
      const { page, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      await page.getByRole('tab', { name: 'רדיו' }).click();
      await page.locator('aside').getByRole('button', { name: 'תחנת רדיו' }).first().click();
      await isPlaying(page);
      await page.getByRole('tab', { name: 'טלוויזיה' }).click();
      await page.locator('aside').getByRole('button', { name: 'ערוץ ראשון' }).first().click();
      await isPlaying(page);
      await page.getByRole('button', { name: /שניות אחורה/ }).waitFor({ state: 'attached' });
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press('ArrowLeft');
      await page.locator('[data-direction="back"]').waitFor({ state: 'attached', timeout: 3000 });
      await close();
    },
    'keys go to the focused button and the open window': async (name) => {
      const { page, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      // A channel picked with the mouse: Space still pauses, as in any video site.
      await page.locator('aside').getByRole('button', { name: 'ערוץ ראשון' }).first().click();
      await page.keyboard.press('Space');
      assert.equal(await isPaused(page), true, 'after a click, Space is the player’s');
      await page.keyboard.press('Space');
      await isPlaying(page);
      // A button reached with the keyboard: Space presses it.
      const settings = page.getByRole('button', { name: 'הגדרות' });
      for (let tabs = 0; tabs < 12; tabs += 1) {
        await page.keyboard.press('Tab');
        if (await settings.evaluate((button) => button === document.activeElement)) break;
      }
      await page.keyboard.press('Space');
      await page.locator('dialog[open]').waitFor();
      assert.equal(await isPaused(page), false, 'and leaves the player alone');
      await page.keyboard.press('Digit2');
      assert.equal(new URL(page.url()).searchParams.get('ch') ?? 'one', 'one');
      await close();
    },
    'the sleep timer holds while a channel is down, and its message goes with it': async (name) => {
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      // The controls are hidden while nothing moves, as for a viewer.
      await page.mouse.move(500, 300);
      await page.mouse.move(520, 320);
      await page.getByRole('button', { name: 'אפשרויות נוספות' }).click();
      await page.getByRole('menuitem', { name: /טיימר שינה/ }).click();
      // Hurried only now, with the choice: the controls hide by a timer too.
      await page.getByRole('menuitemradio', { name: /15/ }).evaluate((choice) => {
        window.isHurried = true;
        choice.click();
      });
      world.isStreamDown = true;
      const message = page.getByText('הנגן נעצר לפי טיימר השינה');
      await message.waitFor({ timeout: 20_000 });
      // The browser may tell of a play that the timer has already undone: it means nothing.
      await page.evaluate(async () => {
        const video = document.querySelector('video');
        // The pause it was undone by is told right after it, always.
        for (const told of ['play', 'pause']) video.dispatchEvent(new Event(told));
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      });
      assert.equal(await message.count(), 1, 'the message stays');
      world.isStreamDown = false;
      await recovered(page);
      assert.equal(await isPaused(page), true, 'nobody pressed play');
      await page.getByRole('tab', { name: 'רדיו' }).click();
      await page.locator('aside').getByRole('button', { name: 'תחנת רדיו' }).first().click();
      await isPlaying(page);
      assert.equal(await message.count(), 0);
      await close();
    },
    'an account without a name still shows a picture': async (name) => {
      const { page, close } = await visit(name, { account: { ...ACCOUNT, name: '' } });
      await page.goto(url);
      await page.getByRole('button', { name: 'החשבון' }).locator('svg').waitFor();
      await close();
    },
    'an own station opens on the radio tab': async (name) => {
      const own = { ...channel('custom-1', 'התחנה שלי', 'radio-world') };
      const { page, close } = await visit(name, {
        'custom-channels': [own],
        'active-channel': own.id,
      });
      await page.goto(url);
      const open = page.getByRole('tab', { selected: true });
      assert.equal(await open.innerText(), 'רדיו');
      await close();
    },
    'signing out holds when the server answers late': async (name) => {
      const beforeAccount = gate();
      const { page, close } = await visit(name, { account: ACCOUNT }, { beforeAccount });
      await page.goto(url);
      await page.getByRole('button', { name: 'החשבון' }).click();
      await page.getByRole('button', { name: 'התנתקות' }).click();
      const guest = page.getByRole('button', { name: 'התחברות' });
      await guest.waitFor();
      const answered = page.waitForResponse((response) => response.url().endsWith('/me'));
      beforeAccount.open();
      await (await answered).finished();
      await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 50)));
      assert.equal(await guest.isVisible(), true);
      assert.equal(await page.evaluate(() => localStorage.getItem('live-video:account')), 'null');
      await close();
    },
    'a refused report says whether to wait a minute or a day': async (name) => {
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      await page.goto(url);
      await page
        .getByRole('button', { name: /^דיווח/ })
        .first()
        .click();
      const form = page.locator('dialog[open]');
      for (const [seconds, words] of [
        [60, 'נסו שוב בעוד דקה'],
        [3600, 'נסו שוב מחר'],
      ]) {
        world.retryAfter = seconds;
        await form.getByRole('button', { name: 'שליחה' }).click();
        await form.getByRole('alert').getByText(words).waitFor();
      }
      await close();
    },
    'admin: an edit made while saving is still to be saved': async (name) => {
      const beforeSave = gate();
      const { page, world, close } = await visit(name, { account: ACCOUNT }, { beforeSave });
      await page.goto(`${url}#/admin`);
      await editChannel(page);
      const field = nameField(page);
      const save = page.getByRole('button', { name: 'שמירה' });
      await field.fill('שם אחד');
      await save.click();
      await field.fill('שם אחר');
      const answered = page.waitForResponse((response) => response.url().endsWith('/channels'));
      beforeSave.open();
      await answered;
      await page.getByText('שינוי אחד').waitFor();
      await save.click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      assert.deepEqual(
        world.saves.map(([first]) => first.name),
        ['שם אחד', 'שם אחר'],
      );
      await close();
    },
    'admin: what needs doing comes first, and is done from there': async (name) => {
      const report = { id: 'r1', channelId: 'one', channelName: 'ערוץ', createdAt: SAVED_AT };
      const { page, world, close } = await visit(
        name,
        { account: ACCOUNT },
        { reports: [{ ...report, reason: 'not-working', note: 'נתקע' }] },
      );
      await page.goto(`${url}#/admin`);
      const main = page.getByRole('main');
      await page.getByRole('heading', { name: 'לטיפול' }).waitFor();
      await main.getByText('נתקע', { exact: true }).waitFor();
      await main.getByText('3 לא נבדקו').or(main.getByText('2 לא נבדקו')).waitFor();
      await main.getByRole('button', { name: 'בדיקת הכל' }).click();
      await main.getByText('2 תקינים').waitFor();
      await main.getByRole('button', { name: 'טופל' }).click();
      await main.getByText('אין מה לטפל').waitFor();
      assert.deepEqual(world.reports, []);
      await main.getByText('3 תקינים').waitFor();
      await close();
    },
    'admin: a link is replaced, checked, played and saved': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      await page.goto(`${url}#/admin`);
      await editChannel(page);
      const link = page.getByRole('listitem', { name: 'קישור ראשי' });
      await link.getByRole('button', { name: 'החלפה' }).click();
      const field = link.getByRole('textbox');
      await field.fill('http://stream.example/new.m3u8');
      await field.press('Enter');
      await link.getByRole('alert').waitFor();
      // Saved at once, without a press on "replace": the link is not lost.
      await field.fill('https://stream.example/new.m3u8');
      await nameField(page).focus();
      await link.getByText('https://stream.example/new.m3u8').waitFor();
      await link.getByText(/תקין/).waitFor();
      await link.getByRole('button', { name: 'ניגון' }).click();
      await page.waitForFunction(() => document.querySelector('main video')?.currentTime > 0);
      await link.getByRole('button', { name: 'עצירה' }).click();
      await page.getByRole('button', { name: 'הוספת קישור גיבוי' }).click();
      await page
        .getByRole('textbox', { name: 'קישור גיבוי' })
        .fill('https://stream.example/b.m3u8');
      await page.getByRole('button', { name: 'הוספה', exact: true }).last().click();
      const backup = page.getByRole('listitem', { name: 'קישור גיבוי 1' });
      await backup.getByRole('button', { name: 'הפיכה לראשי' }).click();
      await link.getByText('https://stream.example/b.m3u8').waitFor();
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      assert.deepEqual(world.saves[0][0].sources, [
        'https://stream.example/b.m3u8',
        'https://stream.example/new.m3u8',
      ]);
      await close();
    },
    'admin, phone: Back closes a channel and a screen before it leaves, and the list keeps its place':
      async (name) => {
        const { page, close } = await visit(name, { account: ACCOUNT });
        await page.setViewportSize({ width: 390, height: 300 });
        await page.goto(url);
        await page.evaluate(() => (window.location.hash = '#/admin'));
        await openTab(page, 'ערוצים');
        const last = page.getByRole('main').getByRole('listitem').last().getByRole('button');
        await last.scrollIntoViewIfNeeded();
        await page.evaluate(() => window.scrollBy(0, 30));
        await last.click({ trial: true });
        const scrolled = await page.evaluate(() => window.scrollY);
        assert.ok(scrolled > 0);
        await last.click();
        await nameField(page).waitFor();
        assert.equal(await adminNav(page).count(), 0, 'the channel has the screen to itself');
        await page.goBack();
        await nameField(page).waitFor({ state: 'detached' });
        await page.getByRole('heading', { name: 'ערוצים' }).waitFor();
        assert.equal(await page.evaluate(() => window.scrollY), scrolled);
        await openTab(page, 'עוד');
        await page.getByRole('main').getByRole('button', { name: 'יומן פעולות' }).click();
        await page.getByRole('heading', { name: 'יומן פעולות' }).waitFor();
        await page.getByRole('button', { name: 'חזרה', exact: true }).click();
        await page.getByRole('heading', { name: 'עוד' }).waitFor();
        await page.goBack();
        await adminNav(page).waitFor({ state: 'detached' });
        assert.equal(new URL(page.url()).hash, '');
        await close();
      },
    'admin: channels are put in order, and a new one starts from a link': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      await page.goto(`${url}#/admin`);
      await openTab(page, 'ערוצים');
      await page.getByRole('button', { name: 'שינוי סדר הערוצים' }).click();
      const handle = (nth) => page.getByRole('button', { name: /שינוי מקום/ }).nth(nth);
      const names = () => page.locator('main ol').first().locator('li bdi').allTextContents();
      await handle(1).waitFor();
      const before = await names();
      const wait = page.getByText('שינוי אחד שלא נשמר');
      const drag = async (from, to, end = () => page.mouse.up()) => {
        const [start, goal] = [await handle(from).boundingBox(), await handle(to).boundingBox()];
        await page.mouse.move(start.x + 20, start.y + start.height / 2);
        await page.mouse.down();
        await page.mouse.move(goal.x + 20, goal.y + goal.height / 2, { steps: 5 });
        await end();
      };
      // Escape puts it back; a drag moves it; the keyboard does too.
      await drag(0, 1, () => page.keyboard.press('Escape'));
      await page.mouse.up();
      assert.deepEqual(await names(), before);
      assert.equal(await wait.count(), 0);
      await drag(0, 1);
      await wait.waitFor();
      const swapped = [before[1], before[0], ...before.slice(2)];
      assert.deepEqual(await names(), swapped);
      await handle(0).press('ArrowDown');
      await wait.waitFor({ state: 'detached' });
      assert.deepEqual(await names(), before);
      await page.waitForFunction(() => document.activeElement?.closest('li'));
      await page.keyboard.press('ArrowUp');
      await wait.waitFor();
      assert.deepEqual(await names(), swapped);
      // Nothing else is opened from the middle of it: not a channel, a tab or the menu.
      const inMode = page.locator('[data-editing]');
      assert.equal(
        await inMode.getByRole('button', { name: 'ערוץ ראשון', exact: true }).count(),
        0,
      );
      assert.equal(await inMode.getByRole('link').count(), 0);
      assert.equal(await inMode.locator('button[aria-expanded]').count(), 0);
      assert.equal(await adminNav(page).evaluate((nav) => nav.inert), true);
      // The phone's Back leaves it too, for the channels.
      await page.goBack();
      await page.getByRole('searchbox').waitFor();
      await page.goForward();
      await page.getByRole('button', { name: 'סיום', exact: true }).click();
      await page.getByRole('searchbox').waitFor();
      await openTab(page, 'הוספה');
      await page
        .getByRole('textbox', { name: 'קישור, אתר או שם' })
        .fill('https://stream.example/n.m3u8');
      await page.getByRole('button', { name: 'המשך', exact: true }).click();
      await nameField(page).fill('ערוץ נוסף');
      await page.getByLabel('תווית קצרה').fill('נוסף');
      await page.getByLabel(/^מזהה/).fill('extra');
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      assert.deepEqual(
        world.saves[0].map(({ id }) => id),
        ['extra', 'two', 'one', ...CHANNELS.slice(2).map(({ id }) => id)],
      );
      await page.getByRole('button', { name: 'מחיקת הערוץ' }).click();
      await page.getByRole('button', { name: 'למחוק את הערוץ? לחצו שוב' }).click();
      await nameField(page).waitFor({ state: 'detached' });
      await page.getByText('שינוי אחד שלא נשמר').waitFor();
      await close();
    },
    'admin: one field takes a page or a name, and a channel says where it is listed': async (
      name,
    ) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      await page.goto(`${url}#/admin`);
      await openTab(page, 'הוספה');
      const entry = page.getByRole('textbox', { name: 'קישור, אתר או שם' });
      const create = page.getByRole('button', { name: 'ערוץ חדש מהקישור' });
      await entry.fill('http://insecure.example/x.m3u8');
      await entry.press('Enter');
      await page.getByRole('alert').getByText('https://').waitFor();
      await entry.fill('www.station.example/live');
      await entry.press('Enter');
      await page.getByText('https://stream.example/found.m3u8').waitFor();
      assert.ok(world.extracted.includes('https://www.station.example/live'));
      await entry.fill('demo');
      await entry.press('Enter');
      await page.getByText('https://stream.example/demo.m3u8').waitFor();
      await page.getByText('חסום אזורית').waitFor();
      await page.getByText('ישראל', { exact: true }).first().waitFor();
      await create.click();
      const where = page.getByRole('group', { name: 'איפה הוא מופיע' });
      await where.getByRole('combobox').first().selectOption('radio-regional');
      await where.getByText('רדיו · אזוריות · תחנות נוספות').waitFor();
      await where.getByRole('combobox').nth(1).selectOption('haifa');
      await where.getByText('רדיו · אזוריות · חיפה').waitFor();
      await openTab(page, 'ערוצים');
      await page.getByRole('heading', { name: 'רדיו · אזוריות · חיפה' }).waitFor();
      await close();
    },
    'admin: whole channels are added by one paste, and saved only by the save button': async (
      name,
    ) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      await page.goto(`${url}#/admin`);
      await openTab(page, 'הוספה');
      const entry = page.getByRole('textbox', { name: 'קישור, אתר או שם' });
      const pasted = ['new-a', 'new-b', CHANNELS[0].id].map((id) => ({
        id,
        name: `Pasted ${id}`,
        short: 'P',
        group: 'arabic',
        sources: ['https://stream.example/pasted.m3u8'],
      }));
      await entry.fill('[{"id":"x"}]');
      await entry.press('Enter');
      await page.getByRole('alert').getByText('לא נוסף דבר').waitFor();
      await entry.fill(JSON.stringify(pasted));
      await entry.press('Enter');
      await page.getByText('נוספו 2 ערוצים').waitFor();
      await page.getByText(`כבר ברשימה, ולכן לא נוספו: Pasted ${CHANNELS[0].id}`).waitFor();
      assert.equal(world.saves.length, 0);
      await page.getByText('2 שינויים שלא נשמרו').waitFor();
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await waitUntil(() => world.saves.length === 1);
      await close();
    },
    'picture in picture from full screen leaves full screen first': async (name) => {
      const { page, close } = await visit(name, { 'active-channel': 'one' });
      await page.goto(url);
      await page.getByRole('button', { name: /^הפעלת/ }).waitFor();
      await page.keyboard.press('Space');
      await isPlaying(page);
      await page.evaluate(() => {
        HTMLVideoElement.prototype.requestPictureInPicture = function () {
          window.askedInFullScreen = document.fullscreenElement !== null;
          return Promise.reject(new Error('not here'));
        };
      });
      await page.keyboard.press('f');
      await page.waitForFunction(() => document.fullscreenElement !== null);
      await page.keyboard.press('p');
      await page.waitForFunction(() => window.askedInFullScreen === false);
      await close();
    },
    'admin: a channel only the admin has a link for says so': async (name) => {
      const list = {
        channels: ['mine', 'bare'].map((id) => ({ ...channel(id, `ערוץ ${id}`), sources: [] })),
        savedAt: SAVED_AT,
      };
      const overrides = { mine: ['https://stream.example/own/live.m3u8'] };
      const sources = { overrides, providerUrl: null, providerToken: null };
      const { page, close } = await visit(name, { account: ACCOUNT }, { list, sources });
      await page.goto(`${url}#/admin`);
      const row = (id) => page.getByRole('main').getByRole('listitem').filter({ hasText: id });
      await row('mine').getByText('רק אצלך').waitFor();
      await row('bare').getByText('בלי קישור').waitFor();
      await close();
    },
    'admin: a new link can go to a channel that is there already': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      await page.goto(`${url}#/admin`);
      await openTab(page, 'הוספה');
      await page.getByLabel('קישור, אתר או שם').fill('https://stream.example/new/live.m3u8');
      await page.keyboard.press('Enter');
      const pick = page.getByRole('combobox', { name: 'ערוץ', exact: true });
      await pick.selectOption({ label: 'ערוץ ראשון' });
      await page.getByRole('heading', { name: 'ערוץ ראשון' }).waitFor();
      await page.getByRole('listitem', { name: 'קישור גיבוי 1' }).getByText('/new/live').waitFor();
      assert.equal(await pick.count(), 0, 'it is no longer a new channel');
      await page.getByText('שינוי אחד שלא נשמר').waitFor();
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await waitUntil(() => world.saves.length === 1);
      assert.equal(world.saves[0].length, CHANNELS.length, 'no channel was added');
      assert.equal(world.saves[0].find(({ id }) => id === 'one').sources.length, 2);
      await close();
    },
    'admin: the channels do not wait for the reports': async (name) => {
      const beforeReports = gate();
      const { page, close } = await visit(name, { account: ACCOUNT }, { beforeReports });
      await page.goto(`${url}#/admin`);
      await openTab(page, 'ערוצים');
      await page.getByRole('main').getByRole('listitem').first().waitFor();
      await openTab(page, 'לטיפול');
      await page.getByText('עוד לא הייתה בדיקה יומית').waitFor();
      const isAllFine = page.getByText('אין מה לטפל');
      assert.equal(await isAllFine.count(), 0, 'nothing is promised before they are known');
      beforeReports.open();
      await isAllFine.waitFor();
      await close();
    },
    'admin: a save that works clears the error before it': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT }, { saveStatus: 500 });
      await page.goto(`${url}#/admin`);
      await editChannel(page);
      await nameField(page).fill('שם אחד');
      const save = page.getByRole('button', { name: 'שמירה' });
      await save.click();
      await page.getByRole('alert').waitFor();
      world.saveStatus = null;
      await save.click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      assert.equal(await page.getByRole('alert').count(), 0);
      await close();
    },
    'admin: a list saved elsewhere meanwhile is not overwritten unasked': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      const elsewhere = {
        channels: CHANNELS.map((one) => (one.id === 'two' ? { ...one, name: 'ממקום אחר' } : one)),
        savedAt: '2026-12-02T00:00:00.000Z',
      };
      const editThenConflict = async (text) => {
        await editChannel(page);
        await nameField(page).fill(text);
        world.saveStatus = 409;
        world.list = elsewhere;
        await page.getByRole('button', { name: 'שמירה', exact: true }).click();
        await page.getByRole('alert').getByText('נשמרה בינתיים').waitFor();
      };
      await page.goto(`${url}#/admin`);
      await editThenConflict('שם אחד');
      assert.equal(world.bases[0], SAVED_AT);
      // The edit is still there, and can be saved over the other one, knowingly.
      assert.equal(await nameField(page).inputValue(), 'שם אחד');
      world.saveStatus = null;
      await page.getByRole('button', { name: 'שמירת שלי במקומה' }).click();
      await page.getByRole('button', { name: 'לחצו שוב' }).click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      assert.equal(world.bases[1], undefined);

      // Or dropped for the newer list.
      await editThenConflict('שם אחר');
      await page.getByRole('button', { name: 'טעינת הרשימה החדשה' }).click();
      await page.getByRole('button', { name: 'לחצו שוב' }).click();
      await page.getByRole('main').getByText('ממקום אחר').first().waitFor();
      assert.equal(await page.getByRole('alert').count(), 0);
      await close();
    },
    'what plays goes on under the about window, in TV mode too': async (name) => {
      for (const isBigScreen of [false, true]) {
        const { page, close } = await visit(name, {
          'active-channel': 'one',
          'big-screen': isBigScreen,
        });
        await openAndPlay(page);
        await countStops(page);
        const about = page.getByRole('dialog', { name: 'ברוכים הבאים' });
        await page.getByRole('button', { name: 'הגדרות' }).click();
        await page.getByRole('button', { name: 'אודות' }).click();
        await about.waitFor();
        await page.goBack();
        await about.waitFor({ state: 'hidden' });
        const at = await page.evaluate(() => document.querySelector('video').currentTime);
        await page.waitForFunction((t) => document.querySelector('video').currentTime > t, at);
        assert.equal(await page.evaluate(() => window.__stops), 0, 'never stopped or reloaded');
        const { bigScreen } = await page.evaluate(() => document.documentElement.dataset);
        assert.equal(bigScreen !== undefined, isBigScreen);
        await close();
      }
    },
    'the site waits, silent, under the admin area, which hands its changes over': async (name) => {
      const { page, close } = await visit(name, { 'active-channel': 'one', account: ACCOUNT });
      await openAndPlay(page);
      await countStops(page);
      const history = await page.evaluate(() => window.history.length);
      await page.getByRole('button', { name: 'מסך אדמין' }).click();
      const heading = adminNav(page);
      await heading.waitFor();
      assert.equal(new URL(page.url()).hash, '#/admin');
      assert.equal(await page.locator('aside nav').isVisible(), false, 'the site is out of sight');
      assert.equal(await isPaused(page), true, 'nothing is heard with nothing to see');
      const at = await page.evaluate(() => document.querySelector('video').currentTime);
      // The site's keys are not the admin area's.
      await page.keyboard.press('Space');
      await page.keyboard.press('Digit2');
      assert.equal(await isPaused(page), true);
      // Nor does it start by itself, as when a lost stream comes back.
      await page.evaluate(() =>
        document
          .querySelector('video')
          .play()
          .catch(() => undefined),
      );
      assert.equal(await isPaused(page), true);
      // Another channel's name is changed, and a message put up.
      await editChannel(page, 1);
      await nameField(page).fill('שם חדש');
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      await openTab(page, 'הודעה למבקרים');
      await page.getByLabel('בעברית', { exact: true }).fill('הלילה תחזוקה');
      await page.getByRole('button', { name: 'הצגה באתר' }).click();
      await page.getByText('מוצגת באתר עד').waitFor();
      await page.getByRole('link', { name: 'חזרה לאתר' }).click();
      await heading.waitFor({ state: 'detached' });
      await page.locator('aside').getByRole('button', { name: 'שם חדש' }).first().waitFor();
      await page.getByRole('complementary', { name: 'הודעה מהאתר' }).waitFor();
      assert.equal(new URL(page.url()).hash, '');
      await isPlaying(page);
      const back = await page.evaluate(() => document.querySelector('video').currentTime);
      assert.ok(back - at < 5 && back >= at, 'from where it stopped, never loaded again');
      // One the viewer paused stays paused. By the browser's own buttons too, with a window left open on the site.
      await pause(page);
      await page.getByRole('button', { name: 'הגדרות' }).click();
      await page.goForward();
      await heading.waitFor();
      // The same settings, without what opens over the site.
      await page.getByRole('button', { name: 'הגדרות' }).click();
      const settings = page.getByRole('dialog', { name: 'הגדרות' });
      await settings.getByRole('radio', { name: 'בהיר' }).click();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
      assert.equal(await settings.getByRole('button', { name: 'אודות' }).count(), 0);
      await settings.getByRole('button', { name: 'סגירה' }).click();
      await page.goBack();
      await heading.waitFor({ state: 'detached' });
      assert.equal(await page.locator('dialog[open]').count(), 0);
      assert.equal(await isPaused(page), true);
      // Chosen there, it is what the site's own window shows too.
      await page.getByRole('button', { name: 'הגדרות' }).click();
      await settings.getByRole('radio', { name: 'בהיר', checked: true }).waitFor();
      // The area itself and the channel opened in it; the way back undid both at once.
      assert.equal(await page.evaluate(() => window.history.length), history + 2);
      await close();
    },
    'picture in picture goes on over the admin area, and is silent once closed': async (name) => {
      const { page, close } = await visit(name, { 'active-channel': 'one', account: ACCOUNT });
      await openAndPlay(page);
      await countStops(page);
      // The simulated stream has no picture to put in the small window, so the browser only says so.
      await page.evaluate(() => {
        window.__inPicture = document.querySelector('video');
        Object.defineProperty(document, 'pictureInPictureElement', {
          get: () => window.__inPicture,
        });
      });
      await page.evaluate(() => (window.location.hash = '#/admin'));
      await adminNav(page).waitFor();
      const at = await page.evaluate(() => document.querySelector('video').currentTime);
      await page.waitForFunction((t) => document.querySelector('video').currentTime > t, at);
      assert.equal(await page.evaluate(() => window.__stops), 0);
      await page.evaluate(() => {
        const video = window.__inPicture;
        window.__inPicture = null;
        video.dispatchEvent(new Event('leavepictureinpicture', { bubbles: true }));
      });
      assert.equal(await isPaused(page), true);
      await page.getByRole('link', { name: 'חזרה לאתר' }).click();
      await isPlaying(page);
      await close();
    },
    'what plays goes on under the privacy text': async (name) => {
      const { page, close } = await visit(name, { 'active-channel': 'one' });
      await openAndPlay(page);
      await countStops(page);
      await page.locator('footer').getByRole('link', { name: 'פרטיות' }).click();
      await page.getByRole('dialog').getByText('בלי להתחבר', { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => window.__stops), 0);
      assert.equal(await isPaused(page), false);
      await close();
    },
    'admin: a save answered after going back to the site leaves nothing unsaved': async (name) => {
      const beforeSave = gate();
      const { page, close } = await visit(name, { account: ACCOUNT }, { beforeSave });
      const unsaved = () =>
        page.evaluate(() => sessionStorage.getItem('live-video:unsaved-channels'));
      await page.goto(`${url}#/admin`);
      await editChannel(page);
      await nameField(page).fill('שם אחד');
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await page.getByRole('link', { name: 'חזרה לאתר' }).click();
      await adminNav(page).waitFor({ state: 'detached' });
      assert.notEqual(await unsaved(), null, 'kept until the server has it');
      beforeSave.open();
      await page.waitForFunction(
        () => sessionStorage.getItem('live-video:unsaved-channels') === null,
      );
      await close();
    },
    'use is counted once a day for a device, and says nothing more': async (name) => {
      const { page, world, close } = await visit(name, { 'active-channel': 'one' });
      const both = ['{"use":"tv"}', '{"use":"visit"}'];
      await openAndPlay(page);
      await waitUntil(() => world.uses.length === 2);
      assert.deepEqual([...world.uses].sort(), both);
      await openAndPlay(page);
      await page.waitForLoadState('networkidle');
      assert.equal(world.uses.length, 2, 'not again on the same day');
      await close();
    },
    'an admin and a browser that asks not to be followed are not counted': async (name) => {
      for (const stored of [{ account: ACCOUNT }, {}]) {
        const { page, world, close } = await visit(name, { 'active-channel': 'one', ...stored });
        if (!stored.account)
          await page.addInitScript(() =>
            Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
          );
        await openAndPlay(page);
        await page.waitForLoadState('networkidle');
        assert.deepEqual(world.uses, []);
        await close();
      }
    },
    'the message to everyone: put up, read, closed and taken down': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT });
      const bar = page.getByRole('complementary', { name: 'הודעה מהאתר' });
      await page.goto(`${url}#/admin`);
      await openTab(page, 'הודעה למבקרים');
      await page.getByLabel('בעברית', { exact: true }).fill('הלילה <b>תחזוקה</b>');
      await page.getByRole('button', { name: 'הצגה באתר' }).click();
      await page.getByText('מוצגת באתר עד').waitFor();
      await page.goto(url);
      await bar.getByText('הלילה <b>תחזוקה</b>').waitFor();
      await bar.getByRole('button', { name: 'סגירה' }).click();
      await bar.waitFor({ state: 'detached' });
      const answered = page.waitForResponse((response) => response.url().endsWith('/message'));
      await page.reload();
      await answered;
      await page.waitForLoadState('networkidle');
      assert.equal(await bar.count(), 0, 'stays closed on this device');
      await page.goto(`${url}#/admin`);
      await openTab(page, 'הודעה למבקרים');
      await page.getByRole('button', { name: 'הסרת ההודעה' }).click();
      await page.getByRole('button', { name: 'להסיר? לחצו שוב' }).click();
      await page.getByRole('button', { name: 'הצגה באתר' }).waitFor();
      assert.equal(world.message, null);
      await close();
    },
    'a screen that breaks says so, and can be loaded again or left': async (name) => {
      const { page, close } = await visit(name, {
        account: ACCOUNT,
        'active-channel': 'one',
        favorites: ['two'],
      });
      let isBlocked = true;
      await page.route(/assets\/AdminPage[^/]*\.js/, (route) =>
        isBlocked ? route.abort() : route.continue(),
      );
      // The failure stays on the device: nothing may be sent to the server, or anywhere.
      const sent = [];
      page.on('request', (request) => {
        if (!['GET', 'OPTIONS'].includes(request.method())) sent.push(request.method());
        const isOwnFile = new URL(request.url()).hostname === 'localhost';
        if (request.method() !== 'GET' || !isOwnFile) sent.push(new URL(request.url()).pathname);
      });
      await page.goto(`${url}#/admin`);
      await page.getByRole('heading', { name: 'משהו השתבש' }).waitFor();
      await page.waitForLoadState('networkidle');
      // Asking who is signed in, and what they set, is what every visit does first.
      assert.deepEqual([...new Set(sent)].sort(), ['/me', '/me/sources'], 'no error report');
      isBlocked = false;
      await page.getByRole('button', { name: 'טעינה מחדש' }).click();
      await adminNav(page).waitFor();
      isBlocked = true;
      await page.reload();
      await page.getByRole('button', { name: 'לדף הראשי' }).click();
      // Not the channel that was open: it may be what broke.
      await page.getByText('מה רואים עכשיו?').first().waitFor();
      const kept = await page.evaluate(() => localStorage.getItem('live-video:favorites'));
      assert.equal(kept, '["two"]', 'favourites stay');
      await close();
    },
    'admin: edits survive a session that ends': async (name) => {
      const { page, world, close } = await visit(name, { account: ACCOUNT }, { saveStatus: 401 });
      await page.goto(`${url}#/admin`);
      await editChannel(page);
      await nameField(page).fill('שם אחד');
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await page.getByText('השינויים שלא נשמרו מחכים').waitFor();
      world.saveStatus = null;
      // Back from Google: the page loads anew, signed in.
      await page.evaluate(
        (account) => localStorage.setItem('live-video:account', JSON.stringify(account)),
        ACCOUNT,
      );
      await page.reload();
      await page.getByText('שינוי אחד').waitFor();
      await page.getByRole('button', { name: 'שמירה', exact: true }).click();
      await page.getByText('נשמר', { exact: true }).waitFor();
      assert.equal(world.saves.at(-1)[0].name, 'שם אחד');
      assert.equal(world.bases.at(-1), SAVED_AT);
      await page.reload();
      await openTab(page, 'ערוצים');
      await page.getByRole('main').getByText('שם אחד').first().waitFor();
      assert.equal(await page.getByText('שלא נשמר').count(), 0, 'nothing waits once saved');
      await close();
    },
  };

  // Each has a browser context of its own, so they run side by side.
  const failures = [];
  await Promise.all(
    Object.entries(tests).map(async ([name, run]) => {
      try {
        await run(name);
        console.log(`ok  ${name}`);
      } catch (error) {
        failures.push(name);
        console.error(`FAILED  ${name}\n${error instanceof Error ? error.message : error}`);
      }
    }),
  );

  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
  await rm(outDir, { recursive: true });
  assert.deepEqual(problems, [], 'no page errors');
  if (failures.length > 0) process.exit(1);
  console.log('\nLive test passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
