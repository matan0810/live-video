// Browser smoke test: drives the built site in a real Chromium, on a desktop and on an
// emulated phone.
//
//   npm run build && npm run e2e
//
// Streams are not reachable from CI, so every request that leaves localhost is refused.
// That makes the "channel unavailable" path deterministic; playback, the account and the
// admin area are tested in live.mjs, against a simulated stream and Worker.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, devices } from 'playwright';
import { preview } from 'vite';

/** The settings, from the one button of the header: a guest's menu, or the account's. */
async function openSettings(page, menuName = /^(תפריט|החשבון שלי)$/, settingsName = 'הגדרות') {
  await page.locator('header').getByRole('button', { name: menuName }).click();
  await page.locator('header').getByRole('button', { name: settingsName }).click();
}

async function openAbout(page) {
  await openSettings(page);
  await page.getByRole('button', { name: 'אודות' }).click();
}

async function main() {
  const server = await preview({ preview: { port: 0 }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  const problems = [];

  const open = async (options, tag) => {
    const context = await browser.newContext(options);
    await context.route(
      (target) => target.hostname !== 'localhost',
      (route) => route.abort(),
    );
    // Anything the Content Security Policy blocks is a failure: the site must live within it.
    await context.exposeFunction('__cspViolation', (what) =>
      problems.push(`${tag}: blocked by the CSP: ${what}`),
    );
    await context.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) =>
        window.__cspViolation(`${e.violatedDirective} ${e.blockedURI}`),
      );
    });
    // Records the media control handlers, which only the operating system can press.
    await context.addInitScript(() => {
      window.__mediaActions = {};
      const set = navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
      navigator.mediaSession.setActionHandler = (action, handler) => {
        window.__mediaActions[action] = handler;
        set(action, handler);
      };
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(`${tag}: ${error.message}`));
    return page;
  };
  const step = (name) => console.log(`ok  ${name}`);
  const sectionTitles = async (page) => {
    const titles = page.locator('nav [data-section-title]');
    await titles.first().waitFor(); // The list loads after the page.
    return titles.allInnerTexts();
  };

  // ---------- Desktop ----------
  const desktop = await open(
    { viewport: { width: 1280, height: 800 }, locale: 'he-IL' },
    'desktop',
  );
  await desktop.goto(url);
  assert.equal(await desktop.evaluate(() => document.documentElement.dir), 'rtl');
  assert.deepEqual(await sectionTitles(desktop), [
    'ישראל',
    'אנגלית',
    'ערבית',
    'רוסית',
    'צרפתית',
    'ספרדית',
    'פרסית',
    'שפות נוספות',
    'פרלמנטים',
  ]);
  assert.equal(await desktop.locator('#section-parliaments').isHidden(), true, 'starts folded');
  const { version } = JSON.parse(await readFile(new URL('../../package.json', import.meta.url)));
  await openAbout(desktop);
  await desktop.getByText(`גרסה ${version}`, { exact: true }).waitFor();
  // Opened from the settings: back to them, then closed.
  await desktop.keyboard.press('Escape');
  await desktop.getByRole('dialog', { name: /ברוכים/ }).waitFor({ state: 'hidden' });
  await desktop.keyboard.press('Escape');
  const policy = await desktop
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  assert.match(policy ?? '', /default-src 'none'/, 'the page carries its CSP');
  assert.match(policy ?? '', /require-trusted-types-for 'script'/, 'with Trusted Types');
  // What the site is, on the page itself and not only in the about window.
  await desktop.locator('main').getByText('כל ערוצי החדשות').waitFor();
  const picks = desktop.getByRole('list', { name: 'מה רואים עכשיו?' }).getByRole('button');
  assert.equal(await picks.count(), 4, 'a few channels to start from');
  step('desktop: channel list, empty state, version and the CSP');

  // A link to the site shows a card in chats: its tags, and the image they point at.
  const shareImage = await desktop.locator('meta[property="og:image"]').getAttribute('content');
  assert.equal(shareImage, 'https://matan0810.github.io/live-video/og-image.png');
  const card = await desktop.request.get(`${url}og-image.png`);
  assert.equal(card.status(), 200);
  assert.equal(card.headers()['content-type'], 'image/png');
  assert.match(
    (await desktop.locator('meta[name="description"]').getAttribute('content')) ?? '',
    /רדיו/,
  );
  step('desktop: a share card for links to the site');

  // From the start screen, one tap away.
  await picks.filter({ hasText: 'כאן 11' }).click();
  await desktop.getByRole('alert').getByText('כאן 11 לא זמין כרגע').waitFor();
  assert.match(desktop.url(), /[?&]ch=kan11/);
  await desktop.getByRole('button', { name: 'כאן 11 לא זמין כרגע' }).waitFor();
  step('desktop: unreachable channel shows the error state and is marked in the list');

  // A channel with no link is left out, until the settings ask for it.
  const sky = desktop.getByRole('button', { name: 'Sky News לא זמין כרגע' });
  assert.equal(await sky.count(), 0);
  await openSettings(desktop);
  await desktop.getByRole('switch', { name: 'ערוצים לא זמינים' }).click();
  await desktop.keyboard.press('Escape');
  await desktop.locator('dialog[open]').waitFor({ state: 'detached' });

  // Then it is marked before anyone tries, with nothing to retry.
  await desktop.getByRole('button', { name: 'Sky News לא זמין כרגע' }).waitFor();
  await desktop.getByRole('button', { name: 'Sky News לא זמין כרגע' }).click();
  await desktop.getByRole('alert').getByText('אין כרגע קישור לשידור').waitFor();
  assert.equal(await desktop.getByRole('button', { name: 'נסה שוב עכשיו' }).count(), 0);
  await desktop.getByRole('button', { name: 'כאן 11 לא זמין כרגע' }).click();
  step('desktop: a channel with no link is listed only when asked for, without retries');

  // A shared link to one opens it all the same.
  const linked = await open({ viewport: { width: 1280, height: 800 } }, 'link to no link');
  await linked.goto(`${url}?ch=sky-news`);
  await linked.getByRole('heading', { name: 'Sky News' }).waitFor();
  await linked.context().close();
  step('desktop: a shared link opens a channel that is not listed');

  // A channel that works only in part says so: briefly in the list, in full under the player.
  await desktop.getByRole('button', { name: 'Fox News ללא קול' }).click();
  await desktop.locator('main h2 + span', { hasText: 'ללא קול' }).waitFor();
  await desktop.getByRole('button', { name: 'כאן 11 לא זמין כרגע' }).click();
  // HEVC only (ABC News) is said only where this browser cannot play it.
  const playsHevc = await desktop.evaluate(() =>
    MediaSource.isTypeSupported('video/mp4; codecs="hvc1.1.6.L120.90"'),
  );
  const abc = desktop.locator('aside').getByRole('button', { name: /^ABC News/ });
  assert.equal(
    (await abc.innerText()).includes('לא נתמך בדפדפן הזה'),
    !playsHevc,
    `the HEVC tag follows this browser (plays HEVC: ${playsHevc})`,
  );
  step('desktop: a channel that works in part is tagged in the list and under the player');

  await desktop.keyboard.press('ArrowDown');
  // N12 has no link, so stepping skips it.
  await desktop.getByRole('heading', { name: 'רשת 13' }).waitFor();
  await desktop.keyboard.press('Digit1');
  await desktop.getByRole('heading', { name: 'כאן 11' }).waitFor();
  step('desktop: keyboard switches channels');

  // The player's own controls (Video.js), not the browser's, labelled in the site's language.
  assert.equal(await desktop.locator('video[controls]').count(), 0, 'no browser controls');
  await desktop.locator('[data-media-container], video').first().waitFor();
  step('desktop: the player uses its own controls');

  // The system's media controls (lock screen, headphones) show the channel and switch it.
  const mediaTitle = () => desktop.evaluate(() => navigator.mediaSession.metadata?.title);
  assert.equal(await mediaTitle(), 'כאן 11');
  await desktop.evaluate(() => window.__mediaActions.nexttrack());
  await desktop.getByRole('heading', { name: 'רשת 13' }).waitFor();
  assert.equal(await mediaTitle(), 'רשת 13');
  await desktop.evaluate(() => window.__mediaActions.previoustrack());
  await desktop.getByRole('heading', { name: 'כאן 11' }).waitFor();
  step('desktop: media controls show the channel and switch it');

  // The channel guide stands in for the list where the list is hidden, and opens only on purpose.
  const guide = desktop.getByRole('navigation', { name: 'מדריך ערוצים' });
  const guideButton = desktop.getByRole('button', { name: 'מדריך ערוצים (G)' });
  await desktop.keyboard.press('KeyG');
  assert.equal(await guide.count(), 0, 'no guide in the normal layout, beside the list itself');
  await desktop.keyboard.press('KeyT');
  const video = await desktop.locator('video').boundingBox();
  await desktop.mouse.move(video.x + video.width / 2, video.y + 20);
  await desktop.mouse.move(video.x + video.width / 2 + 20, video.y + 30);
  await guideButton.waitFor();
  assert.equal(await guide.count(), 0, 'moving over the picture opens nothing');
  // The step buttons say where they lead.
  await desktop.getByRole('button', { name: 'הערוץ הבא' }).hover();
  await desktop.locator('[data-controls] bdi', { hasText: 'רשת 13' }).waitFor();
  await guideButton.click();
  await guide.waitFor();
  // Once the picture has made room, nothing of it is under the guide.
  await desktop.waitForFunction(() => {
    const picture = document.querySelector('video').getBoundingClientRect();
    const panel = document.querySelector('nav[data-interactive]').getBoundingClientRect();
    return picture.right <= panel.left + 1 || picture.left >= panel.right - 1;
  });
  await guide.getByRole('button', { name: 'רשת 13' }).click();
  await desktop.getByRole('heading', { name: 'רשת 13' }).waitFor();
  await guide.waitFor({ state: 'detached' });
  // The badge says what came on, for a moment.
  await desktop.locator('[data-visible="true"]:has(> bdi)', { hasText: 'רשת 13' }).waitFor();
  // By remote (or keyboard): OK opens on the channel playing, arrows move, OK plays, Back closes.
  await desktop.evaluate(() => document.activeElement?.blur());
  await desktop.keyboard.press('Enter');
  const focused = () => desktop.evaluate(() => document.activeElement?.textContent ?? '');
  await guide.waitFor();
  assert.match(await focused(), /רשת 13/, 'it opens on the channel playing');
  await desktop.keyboard.press('ArrowRight');
  const beside = await focused();
  assert.doesNotMatch(beside, /רשת 13/, 'an arrow moves to a neighbour');
  await desktop.getByRole('heading', { name: 'רשת 13' }).waitFor();
  await desktop.keyboard.press('ArrowLeft');
  assert.match(await focused(), /רשת 13/, 'and back, without switching channel');
  await desktop.evaluate(() =>
    document.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'GoBack', bubbles: true, cancelable: true }),
    ),
  );
  await guide.waitFor({ state: 'detached' });
  await desktop.mouse.move(video.x + video.width / 2, video.y + video.height * 0.8);
  await desktop.mouse.move(video.x + video.width / 2 + 20, video.y + video.height * 0.8);
  await desktop.getByRole('button', { name: 'הצגת רשימת הערוצים (T)' }).click();
  await desktop.getByRole('button', { name: 'מצב קולנוע (T)' }).waitFor({ state: 'attached' });
  step('desktop: the channel guide, by mouse and by remote, never covers the picture');

  await desktop.keyboard.press('KeyF');
  await desktop.waitForFunction(() =>
    document.fullscreenElement?.matches('[data-immersive="true"]'),
  );
  await desktop.keyboard.press('KeyG');
  await guide.waitFor();
  await desktop.keyboard.press('KeyG');
  await guide.waitFor({ state: 'detached' });
  // Streams are unreachable here, so this channel has failed: switching must still work.
  await desktop.getByRole('alert').waitFor();
  await desktop.mouse.move(600, 300);
  await desktop.mouse.move(610, 310);
  await desktop.getByRole('button', { name: 'הערוץ הבא' }).click();
  await desktop.getByRole('heading', { name: 'עכשיו 14' }).waitFor();
  await desktop.keyboard.press('KeyF');
  await desktop.waitForFunction(() => document.fullscreenElement === null);
  step('desktop: full screen has the channel guide, and channel switching on a failed channel');

  await desktop.getByRole('button', { name: 'הוספת CNN International למועדפים' }).click();
  assert.equal((await sectionTitles(desktop))[0], 'מועדפים');
  // Amber: red is only for what plays now.
  const star = desktop
    .locator('aside')
    .getByRole('button', { name: 'הסרת CNN International מהמועדפים' });
  await star.waitFor();
  await desktop.mouse.move(600, 300);
  await desktop.waitForFunction(
    (element) => getComputedStyle(element).color === 'rgb(201, 133, 0)',
    await star.elementHandle(),
  );
  step('desktop: favourites come first, with an amber star');

  const arabic = desktop.getByRole('button', { name: /^ערבית/, expanded: true });
  await arabic.click();
  await desktop
    .getByRole('button', { name: /^ערבית/, expanded: false })
    .getByText('10 ערוצים')
    .waitFor();
  assert.equal(await desktop.locator('#section-arabic').isHidden(), true);
  await desktop.reload();
  assert.equal(await desktop.locator('#section-arabic').isHidden(), true, 'folding is remembered');
  await desktop.getByRole('button', { name: /^ערבית/, expanded: false }).click();
  assert.equal(await desktop.locator('#section-arabic').isVisible(), true);
  // A language's own section starts folded; opening it is remembered too.
  assert.equal(await desktop.locator('#section-language-ru').isHidden(), true);
  await desktop.getByRole('button', { name: /^רוסית/, expanded: false }).click();
  await desktop.reload();
  await desktop.locator('#section-language-ru').getByText('Настоящее Время').waitFor();
  // One button folds everything, and then opens everything.
  const openSections = desktop.locator('nav button[aria-expanded="true"]');
  await desktop.getByRole('button', { name: 'סגירת כל הקטגוריות' }).click();
  assert.equal(await openSections.count(), 0, 'all folded');
  await desktop.getByRole('button', { name: 'פתיחת כל הקטגוריות' }).click();
  assert.equal(await desktop.locator('nav button[aria-expanded="false"]').count(), 0, 'all open');
  await desktop.getByRole('button', { name: /^רוסית/, expanded: true }).click();
  step('desktop: sections fold and unfold, and it is remembered');

  assert.equal(
    await desktop
      .locator('li', { hasText: 'מכאן 33' })
      .locator('span:not(:has(span))', { hasText: /^AR$/ })
      .count(),
    1,
    'an Arabic channel among the Israeli ones is tagged',
  );
  assert.equal(
    await desktop
      .locator('li', { hasText: 'רשת 13' })
      .locator('span:not(:has(span))', { hasText: /^HE$/ })
      .count(),
    0,
  );
  step('desktop: language tags only where the section does not say it');

  // Search: "/" jumps to the box, matching is by either name, Enter plays the first.
  await desktop.keyboard.press('Slash');
  await desktop.keyboard.type('cnn int');
  // CNN International is a favourite by now, so it is found under favourites.
  assert.deepEqual(await sectionTitles(desktop), ['מועדפים']);
  await desktop.getByRole('button', { name: 'CNN International', exact: true }).waitFor();
  await desktop.keyboard.press('Enter');
  await desktop.getByRole('heading', { name: 'CNN International' }).waitFor();
  await desktop.getByRole('searchbox', { name: 'חיפוש ערוץ' }).fill('zzz');
  await desktop.getByText('לא נמצא ערוץ בשם הזה').waitFor();
  await desktop.getByRole('searchbox', { name: 'חיפוש ערוץ' }).press('Escape');
  assert.equal((await sectionTitles(desktop)).length > 3, true, 'Escape clears the search');
  // By country, too: folded sections open while searching.
  await desktop.getByRole('searchbox', { name: 'חיפוש ערוץ' }).fill('איראן');
  await desktop.locator('aside').getByText('BBC Persian', { exact: true }).waitFor();
  assert.deepEqual(await sectionTitles(desktop), ['פרסית']);
  await desktop.getByRole('searchbox', { name: 'חיפוש ערוץ' }).press('Escape');
  step('desktop: channel search');

  await openAbout(desktop);
  const about = desktop.getByRole('dialog', { name: 'ברוכים הבאים ל-OnAir' });
  await about.waitFor();
  await about.getByRole('heading', { name: 'קיצורי מקלדת' }).waitFor();
  await about.getByText('תשעת הערוצים הראשונים').waitFor();
  assert.equal(await about.getByRole('link').count(), 0, 'privacy is in the settings alone');
  await about.getByRole('button', { name: 'סגירה' }).click();
  await about.waitFor({ state: 'hidden' });
  // Its address: a mark on the page shows that nothing was loaded again.
  const wasReloaded = () => desktop.evaluate(() => !window.__isSamePage);
  await desktop.evaluate(() => (window.__isSamePage = true));
  const before = desktop.url();
  const entries = await desktop.evaluate(() => history.length);
  await openAbout(desktop);
  await about.waitFor();
  assert.equal(new URL(desktop.url()).hash, '#/about');
  await desktop.goBack();
  await about.waitFor({ state: 'hidden' });
  assert.equal(desktop.url(), before);
  // Back led to the settings it was opened from.
  const underneath = desktop.getByRole('dialog', { name: 'הגדרות' });
  await underneath.getByRole('button', { name: 'סגירה' }).click();
  await underneath.waitFor({ state: 'hidden' });
  await desktop.goForward();
  await about.waitFor();
  // The browser tells of a closing a moment late: by then the window may be open again.
  await about.evaluate(async (dialog) => {
    dialog.dispatchEvent(new Event('close'));
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 50)));
  });
  assert.equal(new URL(desktop.url()).hash, '#/about', 'stays open');
  // Two quick presses go back once, and do not leave the site.
  await about.getByRole('button', { name: 'סגירה' }).evaluate((button) => {
    button.click();
    button.click();
  });
  await about.waitFor({ state: 'hidden' });
  await desktop.waitForURL(before);
  await desktop.goForward();
  await about.getByRole('button', { name: 'סגירה' }).click();
  await about.waitFor({ state: 'hidden' });
  await desktop.waitForURL(before);
  await openAbout(desktop);
  await desktop.keyboard.press('Escape');
  await desktop.waitForURL(before);
  await about.waitFor({ state: 'hidden' });
  await desktop.keyboard.press('Escape');
  await underneath.waitFor({ state: 'hidden' });
  assert.equal(await desktop.evaluate(() => history.length), entries, 'no trail of windows');
  assert.equal(await wasReloaded(), false);
  // By a link, it closes to the site itself.
  await desktop.goto(`${url}?ch=reshet13#/about`);
  await about.waitFor();
  await about.getByRole('button', { name: 'סגירה' }).click();
  await about.waitFor({ state: 'hidden' });
  assert.equal(desktop.url(), `${url}?ch=reshet13`);
  await desktop.goto(before);
  step('desktop: the about window explains the site, lists the shortcuts and has an address');

  // Several channels at once: picking from the list adds to the grid; one is heard.
  await desktop
    .getByRole('button', { name: /^כאן 11/ })
    .first()
    .click();
  await desktop.getByRole('button', { name: 'צפייה מרובה' }).click();
  await desktop.locator('aside').getByRole('button', { name: 'רשת 13', exact: true }).click();
  await desktop.getByRole('button', { name: 'הקול מרשת 13', pressed: true }).waitFor();
  await desktop.getByRole('button', { name: 'הקול מכאן 11', pressed: false }).click();
  await desktop.getByRole('button', { name: 'הקול מכאן 11', pressed: true }).waitFor();
  await desktop.getByRole('button', { name: 'הסרת רשת 13' }).click();
  assert.equal(await desktop.locator('video').count(), 1);
  await desktop.getByRole('button', { name: 'חזרה לערוץ אחד' }).click();
  await desktop.getByRole('button', { name: 'צפייה מרובה' }).waitFor();
  step('desktop: multi-view adds channels from the list, moves the sound, and ends');

  // Muted stays muted, even into radio, whose player is a different element.
  await desktop.keyboard.press('KeyM');
  // Radio has a tab of its own: stations never mix with TV channels.
  await desktop.getByRole('tab', { name: 'רדיו' }).click();
  await desktop.getByRole('searchbox', { name: 'חיפוש תחנה' }).waitFor();
  assert.deepEqual(await sectionTitles(desktop), ['ארציות', 'אזוריות', 'שפות נוספות', 'עולם']);
  assert.deepEqual(await desktop.locator('#section-radio-regional h3').allInnerTexts(), [
    'מרכז',
    'ירושלים',
    'חיפה',
    'צפון',
    'דרום',
    'תחנות נוספות',
  ]);
  assert.equal(await desktop.locator('aside').getByRole('button', { name: 'כאן 11' }).count(), 0);
  await desktop.locator('aside').getByRole('button', { name: 'רדיו 103FM', exact: true }).click();
  await desktop.getByRole('heading', { name: 'רדיו 103FM' }).waitFor();
  const isMuted = () => desktop.evaluate(() => document.querySelector('video, audio')?.muted);
  assert.equal(await isMuted(), true, 'mute carries over from TV to radio');
  await desktop.keyboard.press('KeyM');
  assert.equal(await isMuted(), false);
  // Offline here, so the station fails: its message must sit above the card, not under it.
  await desktop.getByRole('alert').getByText('רדיו 103FM לא זמין כרגע').waitFor();
  // The card lets clicks through, so compare the layers themselves.
  const layers = await desktop.evaluate(() => {
    const z = (element) => Number(element ? getComputedStyle(element).zIndex : NaN);
    return {
      message: z(document.querySelector('[role=alert]')),
      card: z(document.querySelector('[data-playing]')),
    };
  });
  assert.ok(
    layers.message > layers.card,
    `a radio station's error shows above its card: ${JSON.stringify(layers)}`,
  );
  assert.equal(await desktop.getByRole('button', { name: 'צפייה מרובה' }).count(), 0);
  // Its recorded programmes: nothing is fetched until they are opened.
  const feeds = [];
  await desktop.route('https://www.omnycontent.com/**', (route) => {
    feeds.push(route.request().url());
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      body: `<rss><channel><item><title>פרק ${feeds.length}</title>
        <pubDate>Tue, ${20 + feeds.length} Dec 2026 03:00:00 +0000</pubDate>
        <itunes:duration>1800</itunes:duration>
        <enclosure url="https://recordings.example/${feeds.length}.mp3" /></item>`,
    });
  });
  const programs = desktop.getByRole('button', { name: 'תוכניות אחרונות' });
  await programs.waitFor();
  assert.equal(feeds.length, 0, 'closed: nothing is loaded');
  await programs.click();
  // The player stays at the top of the screen, but not in the way of this list's end.
  const viewport = desktop.viewportSize();
  await desktop.setViewportSize({ width: 390, height: 500 });
  await desktop.locator('li[data-chosen]').last().scrollIntoViewIfNeeded();
  const lastRow = await desktop.locator('li[data-chosen]').last().boundingBox();
  assert.ok(lastRow && lastRow.y + lastRow.height <= 501, 'the last programme can be reached');
  await desktop.setViewportSize(viewport);
  await desktop.getByRole('button', { name: /פרק 1.*30 דקות/ }).click();
  await desktop.locator('audio[src="https://recordings.example/1.mp3"]').waitFor();
  assert.equal(await desktop.locator('li[data-chosen]').count(), 4, 'one from each programme');
  await desktop.locator('li[data-chosen]').nth(1).getByRole('button').click();
  assert.equal(await desktop.locator('audio').count(), 1, 'one recording at a time');
  await desktop.evaluate(() => document.activeElement?.blur());
  await desktop.keyboard.press('ArrowDown');
  await desktop.getByRole('heading', { name: 'רדיוס 100FM' }).waitFor();
  assert.equal(await programs.count(), 0, 'a station without recordings offers none');
  assert.equal(await desktop.locator('audio').count(), 0, 'changing station ends the recording');
  // R switches between the tabs.
  await desktop.keyboard.press('KeyR');
  await desktop.getByRole('tab', { name: 'טלוויזיה', selected: true }).waitFor();
  await desktop.keyboard.press('KeyR');
  await desktop.getByRole('tab', { name: 'רדיו', selected: true }).waitFor();
  await desktop.getByRole('tab', { name: 'טלוויזיה' }).click();
  await desktop
    .locator('aside')
    .getByRole('button', { name: /^כאן 11/ })
    .first()
    .waitFor();
  assert.equal(await desktop.locator('aside').getByRole('button', { name: 'גלגלצ' }).count(), 0);
  step('desktop: radio in its own tab, a station shows its card, stepping stays in radio');

  await desktop.getByRole('button', { name: 'הוספת ערוץ משלך' }).click();
  // The form follows the open tab: from Radio, a link alone becomes a station of one's own.
  await desktop.getByRole('tab', { name: 'רדיו' }).click();
  await desktop.getByRole('radio', { name: 'רדיו', checked: true }).waitFor();
  // A link alone is enough: Enter adds it, named after its site.
  await desktop.getByLabel('קישור לשידור (m3u8)').fill('https://www.only-link.example/x.m3u8');
  await desktop.getByLabel('קישור לשידור (m3u8)').press('Enter');
  await desktop.getByRole('heading', { name: 'only-link.example' }).waitFor();
  await desktop.getByRole('tab', { name: 'רדיו', selected: true }).waitFor();
  assert.ok((await sectionTitles(desktop)).includes('התחנות שלי'), 'listed as my stations');
  await desktop.locator('[data-playing]').waitFor();
  await desktop.getByRole('button', { name: 'מחיקת only-link.example' }).click();
  // Choosing the other kind moves the list there, from Radio to TV.
  await desktop.getByRole('button', { name: 'הוספת ערוץ משלך' }).click();
  await desktop.getByRole('radio', { name: 'טלוויזיה' }).click();
  await desktop.getByLabel('קישור לשידור (m3u8)').fill('https://www.chosen-tv.example/x.m3u8');
  await desktop.getByLabel('קישור לשידור (m3u8)').press('Enter');
  await desktop.getByRole('tab', { name: 'טלוויזיה', selected: true }).waitFor();
  await desktop.getByRole('button', { name: 'מחיקת chosen-tv.example' }).click();
  await desktop.getByRole('button', { name: 'הוספת ערוץ משלך' }).click();
  await desktop.getByLabel('שם הערוץ (לא חובה)').fill('בדיקה');
  await desktop.getByLabel('קישור לשידור (m3u8)').fill('http://insecure.example/a.m3u8');
  await desktop.getByRole('button', { name: 'הוספה', exact: true }).click();
  await desktop.getByRole('alert').getByText('https').waitFor();
  await desktop.getByLabel('קישור לשידור (m3u8)').fill('https://stream.example/a.m3u8');
  await desktop.getByLabel('קישור לשידור (m3u8)').press('Control+Enter');
  await desktop.getByRole('heading', { name: 'בדיקה' }).waitFor();
  step('desktop: a custom channel is validated and added by Enter, Ctrl+Enter or a link alone');

  await desktop.reload();
  await desktop.getByRole('heading', { name: 'בדיקה' }).waitFor();
  assert.deepEqual(await sectionTitles(desktop), [
    'מועדפים',
    'הערוצים שלי',
    'ישראל',
    'אנגלית',
    'ערבית',
    'רוסית',
    'צרפתית',
    'ספרדית',
    'פרסית',
    'שפות נוספות',
    'פרלמנטים',
  ]);
  await desktop.getByRole('button', { name: 'מחיקת בדיקה' }).click();
  assert.deepEqual(await sectionTitles(desktop), [
    'מועדפים',
    'ישראל',
    'אנגלית',
    'ערבית',
    'רוסית',
    'צרפתית',
    'ספרדית',
    'פרסית',
    'שפות נוספות',
    'פרלמנטים',
  ]);
  step('desktop: choices survive a reload; a custom channel can be deleted');

  await desktop.goto(`${url}#/admin`);
  await desktop.getByRole('heading', { name: 'מסך האדמין לא פעיל' }).waitFor();
  step('desktop: the admin area is inert without an API');

  const sent = {
    links: ['https://stream.example/live.m3u8'],
    title: 'Test',
    page: 'https://tv.example/',
  };
  await desktop.goto(`${url}#/admin?add=${encodeURIComponent(JSON.stringify(sent))}`);
  await desktop.getByRole('heading', { name: 'מסך האדמין לא פעיל' }).waitFor();
  step('desktop: an address from the bookmark opens the admin area');

  await desktop.goto(url);
  const settings = desktop.getByRole('dialog', { name: 'הגדרות' });
  await openSettings(desktop);
  await settings.getByRole('combobox', { name: 'שפה' }).selectOption('English');
  assert.equal(await desktop.evaluate(() => document.documentElement.dir), 'ltr');
  assert.equal(await desktop.evaluate(() => document.documentElement.lang), 'en');
  await desktop.getByText('Israel', { exact: true }).waitFor();
  await desktop.getByRole('button', { name: 'Kan 11', exact: true }).waitFor();
  await desktop.reload();
  await openSettings(desktop, 'Menu', 'Settings');
  await desktop
    .getByRole('dialog', { name: 'Settings' })
    .getByRole('combobox', { name: 'Language' })
    .selectOption('עברית');
  assert.equal(await desktop.evaluate(() => document.documentElement.dir), 'rtl');
  step('desktop: English and Hebrew from the settings, remembered across reloads');

  // The list: rows until the viewer chooses the wall of logos, which is remembered.
  const tileWidth = async () =>
    (await desktop.locator('#section-israel li [data-logo]').first().boundingBox())?.width ?? 0;
  assert.ok((await tileWidth()) < 50, 'rows by default');
  await settings.getByRole('radio', { name: 'לוגואים' }).click();
  await desktop.reload();
  await desktop.locator('#section-israel li').first().waitFor();
  assert.ok((await tileWidth()) > 80, 'a wall of logos, after a reload too');
  await openSettings(desktop);
  await settings.getByRole('radio', { name: 'שורות' }).click();
  step('desktop: the list as rows or as a wall of logos');

  // The look: the device's by default, or chosen; the player stays dark either way.
  const background = () => desktop.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await desktop.emulateMedia({ colorScheme: 'dark' });
  const darkBackground = await background();
  await settings.getByRole('radio', { name: 'בהיר' }).click();
  assert.equal(await desktop.evaluate(() => document.documentElement.dataset.theme), 'light');
  assert.notEqual(await background(), darkBackground, 'the light theme lights the page');
  await settings.getByRole('button', { name: 'סגירה' }).click();
  await desktop.reload();
  assert.equal(await desktop.evaluate(() => document.documentElement.dataset.theme), 'light');
  await desktop
    .getByRole('button', { name: /^כאן 11/ })
    .first()
    .click();
  const frameText = await desktop
    .locator('[data-surface="dark"]')
    .first()
    .evaluate((frame) => getComputedStyle(frame).color);
  assert.equal(frameText, 'rgb(242, 244, 247)', 'the player keeps its dark colours');
  await openSettings(desktop);
  await settings.getByRole('radio', { name: 'אוטומטי' }).click();
  assert.equal(await desktop.evaluate(() => document.documentElement.dataset.theme), undefined);
  assert.equal(await background(), darkBackground, 'auto follows the (dark) device again');
  await settings.getByRole('button', { name: 'סגירה' }).click();
  step('desktop: a light look, chosen and remembered, with a dark player');

  // How long a place in a live stream is kept: two hours until changed, then remembered.
  const resumeKey = () => desktop.evaluate(() => localStorage.getItem('live-video:resume-age'));
  const resume = settings.getByRole('combobox', { name: 'המשך מאיפה שעצרתם' });
  assert.equal(await resumeKey(), null, 'nothing stored until the setting is changed');
  await openSettings(desktop);
  assert.equal(await resume.inputValue(), '2h');
  await resume.selectOption('שעה');
  assert.equal(await resumeKey(), '"1h"');
  await settings.getByRole('button', { name: 'סגירה' }).click();
  await desktop.reload();
  await openSettings(desktop);
  assert.equal(await resume.inputValue(), '1h');
  await resume.selectOption('שעתיים');
  await settings.getByRole('button', { name: 'סגירה' }).click();
  step(
    'desktop: the live-stream memory is a setting: two hours by default, changeable, remembered',
  );

  // TV mode: B, or the setting. The list goes, tabs and a large channel bar come under the player.
  await desktop.keyboard.press('b');
  const bigBar = desktop.getByRole('navigation', { name: 'החלפת ערוץ' });
  await bigBar.waitFor();
  assert.equal(await desktop.locator('aside').isVisible(), false);
  await desktop.reload();
  await bigBar.getByRole('button', { name: 'רשת 13' }).click();
  await desktop.getByRole('heading', { name: 'רשת 13' }).waitFor();
  // The list is hidden, so the tabs come with the bar: radio stations from TV mode.
  await desktop.getByRole('tab', { name: 'רדיו' }).click();
  await bigBar.getByRole('button', { name: 'גלגלצ' }).click();
  await desktop.getByRole('heading', { name: 'גלגלצ' }).waitFor();
  await desktop.getByRole('tab', { name: 'טלוויזיה' }).click();
  await bigBar.getByRole('button', { name: 'רשת 13' }).waitFor();
  await openSettings(desktop);
  await settings.getByRole('switch', { name: 'מצב טלוויזיה', checked: true }).click();
  await settings.getByRole('button', { name: 'סגירה' }).click();
  await bigBar.waitFor({ state: 'detached' });
  await desktop.locator('aside').waitFor();
  step('desktop: TV mode by key and setting, remembered, with its own TV / radio tabs');

  // The account's menu; the way to the admin area is in it only for a signed-in admin.
  const adminRow = desktop.locator('header').getByRole('button', { name: 'מסך אדמין' });
  const avatar = desktop.getByRole('button', { name: 'החשבון שלי' });
  const menu = desktop.getByRole('group', { name: 'החשבון שלי' });
  const signInAs = async (account) => {
    await desktop.evaluate(
      (kept) => localStorage.setItem('live-video:account', JSON.stringify(kept)),
      { token: 't'.repeat(43), name: 'דנה', code: '0123-4567-89ab', ...account },
    );
    await desktop.reload();
    await desktop.locator('aside').waitFor();
  };
  await signInAs({ isAdmin: true, token: 'broken' });
  assert.equal(await avatar.count(), 0, 'a broken account in storage is no one');
  await signInAs({ isAdmin: false });
  await avatar.click();
  await menu.getByText('0123-4567-89ab').waitFor();
  assert.equal(await adminRow.count(), 0, 'no way to the admin area for a viewer');
  await desktop.keyboard.press('Escape');
  await menu.waitFor({ state: 'detached' });
  await signInAs({ isAdmin: true });
  await avatar.click();
  await adminRow.waitFor();

  // Deleting: Cancel has the focus, and the red button waits for the word.
  assert.equal(await menu.getByRole('button').count(), 4, 'code, admin area, settings, sign out');
  await menu.getByRole('button', { name: 'הגדרות' }).click();
  await settings.getByRole('button', { name: 'מחיקת החשבון' }).click();
  const deleting = desktop.getByRole('dialog', { name: 'מחיקת החשבון' });
  const deleteButton = deleting.getByRole('button', { name: 'מחיקת החשבון' });
  const cancel = deleting.getByRole('button', { name: 'ביטול' });
  await cancel.waitFor();
  assert.ok(await cancel.evaluate((button) => button === document.activeElement));
  await settings.waitFor({ state: 'hidden' });
  await deleting.getByText('8 שנים').waitFor();
  assert.ok(await deleteButton.isDisabled(), 'nothing typed');
  await deleting.getByRole('textbox').fill('מחיק');
  assert.ok(await deleteButton.isDisabled(), 'not the whole word');
  await deleting.getByRole('textbox').fill('מחיקה');
  assert.ok(await deleteButton.isEnabled());
  await cancel.click();
  await deleting.waitFor({ state: 'hidden' });

  await avatar.click();
  await menu.getByRole('button', { name: 'התנתקות' }).click();
  await avatar.waitFor({ state: 'detached' });
  assert.equal(await desktop.evaluate(() => localStorage.getItem('live-video:account')), 'null');
  await openSettings(desktop);
  assert.equal(await settings.getByRole('button', { name: 'מחיקת החשבון' }).count(), 0);
  step("desktop: the account's menu, deleting waits for a typed word, and signing out");

  // From the page itself, signed out and with no window open.
  await desktop.goto(url);
  const policyLink = desktop.locator('footer').getByRole('link', { name: 'פרטיות' });
  const pageText = await desktop.evaluate(async () => {
    const html = await (await fetch('privacy.html')).text();
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  });
  for (const [language, title, count] of [
    ['he', 'פרטיות ב-OnAir', 14],
    ['en', 'Privacy at OnAir', 14],
  ]) {
    await desktop.evaluate(
      (to) => localStorage.setItem('live-video:language', JSON.stringify(to)),
      language,
    );
    await desktop.reload();
    await desktop.locator('footer a').click();
    const policy = desktop.getByRole('dialog', { name: title });
    await policy.locator('h3').first().waitFor();
    // Word for word what the page says, whose own links around it are left out.
    const blocks = await policy
      .locator('h3, p')
      .evaluateAll((all) =>
        all.map((one) => one.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean),
      );
    assert.ok(blocks.length >= count, `${language}: all of it`);
    const plain = (text) => text.replace(/\s/g, '');
    for (const block of blocks) assert.ok(plain(pageText).includes(plain(block)), block);
    assert.equal(await policy.locator('a[href^="#"], a[href^="./"]').count(), 0);
    await policy.getByRole('button').click();
    await policy.waitFor({ state: 'hidden' });
  }
  await desktop.evaluate(() => localStorage.setItem('live-video:language', '"he"'));
  await desktop.reload();
  // A press that asks for a new tab is left to the browser, and the address is the page itself.
  // Whether the tab opens is the browser's own doing, which a busy machine does not always show.
  await desktop.evaluate(() => {
    window.__press = new Promise((resolve) =>
      window.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        resolve({ href: link?.href, isTaken: event.defaultPrevented });
        event.preventDefault();
      }),
    );
  });
  await policyLink.click({ modifiers: ['ControlOrMeta'] });
  const press = await desktop.evaluate(() => window.__press);
  assert.deepEqual(press, { href: `${url}privacy.html`, isTaken: false });
  assert.equal(await desktop.locator('dialog[open]').count(), 0);
  const policyPage = await desktop.context().newPage();
  await policyPage.goto(press.href);
  await policyPage.getByRole('heading', { name: 'פרטיות ב-OnAir' }).waitFor();
  await policyPage.close();
  await desktop.reload();
  await desktop.route('**/privacy.html', (route) => route.abort());
  await policyLink.click();
  await desktop.getByRole('alert').getByRole('link', { name: 'פתיחת העמוד' }).waitFor();
  await desktop.unroute('**/privacy.html');
  await desktop.keyboard.press('Escape');
  step('desktop: the privacy page over the site, word for word, and as a page of its own');

  // ---------- Offline ----------
  // A context of its own: request interception would bypass the service worker.
  const offline = await browser.newContext({ locale: 'he-IL' });
  const off = await offline.newPage();
  off.on('pageerror', (error) => problems.push(`offline: ${error.message}`));
  await off.goto(url);
  await off.evaluate(() => navigator.serviceWorker.ready);
  await off.reload();
  await off.waitForFunction(() => navigator.serviceWorker.controller !== null);
  // Let the logos on screen load once and be saved before going offline.
  // (waitForFunction does not wait for a promise, so the asking is repeated from here.)
  const untilSaved = async (what, isRight) => {
    for (const deadline = Date.now() + 10_000; ;) {
      const saved = await off.evaluate(async () =>
        (await (await caches.open('onair-v1')).keys()).map((request) => request.url),
      );
      if (isRight(saved)) return;
      assert.ok(Date.now() < deadline, what);
    }
  };
  await untilSaved('logos are saved', (urls) => urls.some((one) => one.includes('/logos/')));
  // A release may replace a logo's file, so the logos kept from another one go.
  await off.evaluate(async () => {
    const cache = await caches.open('onair-v1');
    await cache.put(`${location.pathname}logos/old.svg`, new Response('old'));
    const page = '<div id="root"></div><script src="/live-video/assets/old.js"></script>';
    await cache.put(location.pathname, new Response(page));
  });
  await off.reload();
  await untilSaved(
    'a new release drops the old logos',
    (urls) => !urls.some((one) => one.endsWith('old.svg')),
  );
  await off.reload();
  await untilSaved('and saves its own', (urls) => urls.some((one) => one.includes('/logos/')));
  await off.goto(`${url}privacy.html`);
  await off.getByRole('heading', { name: 'פרטיות ב-OnAir' }).waitFor();
  await off.goto(url);
  await offline.setOffline(true);
  await off.reload();
  await off.locator('aside').getByRole('button', { name: 'כאן 11', exact: true }).waitFor();
  const shown = await off.evaluate(() => ({
    logos: [...document.images].filter((image) => image.complete && image.naturalWidth > 0).length,
    font: document.fonts.check('16px "Heebo Variable"', 'שלום'),
  }));
  assert.ok(shown.logos > 0, `logos show offline: ${JSON.stringify(shown)}`);
  await offline.close();
  step('offline: the site opens from the saved copy, with its logos');

  // ---------- No channel list ----------
  // A first visit with nothing to show says so, and trying again brings the site.
  const first = await open({ ...devices['iPhone 13'], locale: 'he-IL' }, 'first visit');
  await first.route('**/channels.json', (route) => route.abort());
  await first.goto(url);
  await first.getByRole('alert').getByText('רשימת הערוצים לא נטענה').waitFor();
  await first.unroute('**/channels.json');
  await first.getByRole('button', { name: 'נסה שוב עכשיו' }).tap();
  await first.getByRole('tab', { name: 'רדיו' }).waitFor();
  // From then on the list is kept in the browser: the next visit does not need it to load.
  await first.route('**/channels.json', (route) => route.abort());
  await first.reload();
  await first.getByRole('tab', { name: 'רדיו' }).waitFor();
  await first.context().close();
  step('first visit: a list that does not load says so, can be retried, and is then kept');

  // ---------- Phone ----------
  const phone = await open({ ...devices['iPhone 13'], locale: 'he-IL' }, 'phone');
  await phone.goto(`${url}?ch=cnn-international`);
  await phone.getByRole('heading', { name: 'CNN International' }).waitFor();
  step('phone: a shared link opens its channel');

  const overflow = await phone.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  assert.equal(overflow, 0, 'the page has no sideways scroll');
  const smallTargets = await phone.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((button) => button.offsetParent && button.getBoundingClientRect().height < 36)
      .map((button) => button.getAttribute('aria-label') || button.textContent),
  );
  assert.deepEqual(smallTargets, [], 'every button is a comfortable tap target');
  step('phone: fits the width, comfortable buttons');

  // It waits for a tap; then, as streams are unreachable here, it fails.
  await phone.getByRole('button', { name: 'הפעלת CNN International' }).tap();
  // A failed channel: the retry button is tappable (nothing over it) and answers at once,
  // even though the retry fails again in an instant.
  await phone.getByRole('alert').getByRole('button', { name: 'נסה שוב עכשיו' }).waitFor();
  const retry = phone.getByRole('button', { name: 'נסה שוב עכשיו' });
  const box = await retry.boundingBox();
  assert.ok(box, 'the retry button is on the page');
  const topmost = await phone.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.textContent ?? '',
    { x: box.x + box.width / 2, y: box.y + box.height - 3 },
  );
  assert.equal(topmost, 'נסה שוב עכשיו', 'nothing covers the retry button, even its lower edge');
  await retry.tap();
  await phone.getByRole('status').getByText('מנסה שוב').waitFor({ timeout: 3000 });
  await phone.getByRole('button', { name: 'נסה שוב עכשיו' }).waitFor();
  step('phone: the retry button is tappable and shows that it is trying');

  await phone.evaluate(() => document.querySelector('video').parentElement.requestFullscreen());
  await phone.waitForFunction(() => document.fullscreenElement !== null);
  await phone.locator('video').tap({ force: true });
  assert.equal(
    await phone.getByRole('navigation', { name: 'מדריך ערוצים' }).count(),
    0,
    'a tap on the picture does not open the guide',
  );
  step('phone: full screen shows the picture alone');

  // A Russian or French browser gets its own language, with that language's section open.
  for (const [locale, own] of [
    ['ru-RU', 'Русский'],
    ['fr-FR', 'Français'],
  ]) {
    const foreign = await open({ ...devices['iPhone 13'], locale }, locale);
    await foreign.goto(url);
    const titles = await sectionTitles(foreign);
    assert.equal(titles[3], own, `${locale}: its language comes first after Arabic`);
    await foreign
      .locator(`#section-language-${locale.slice(0, 2)} li`)
      .first()
      .waitFor();
    assert.equal(await foreign.evaluate(() => document.documentElement.dir), 'ltr');
    await foreign.context().close();
  }
  step('phone: Russian and French open in their language');

  // A narrow phone: in every language each choice stays inside its frame, on one line.
  for (const [locale, menuName, settingsName] of [
    ['he-IL', 'תפריט', 'הגדרות'],
    ['en-US', 'Menu', 'Settings'],
    ['ru-RU', 'Меню', 'Настройки'],
    ['fr-FR', 'Menu', 'Réglages'],
  ]) {
    const narrow = await open(
      { ...devices['iPhone 13'], viewport: { width: 360, height: 740 }, locale },
      `narrow ${locale}`,
    );
    await narrow.goto(url);
    await openSettings(narrow, menuName, settingsName);
    await narrow.getByRole('radio').first().waitFor();
    const misfits = await narrow.evaluate(() =>
      [...document.querySelectorAll('dialog[open] [role=radio]')]
        .filter((choice) => {
          const text = document.createRange();
          text.selectNodeContents(choice);
          const inner = text.getBoundingClientRect();
          const frame = choice.parentElement.getBoundingClientRect();
          const isOutside = inner.left < frame.left + 6 || inner.right > frame.right - 6;
          return isOutside || text.getClientRects().length > 1;
        })
        .map((choice) => choice.textContent),
    );
    assert.deepEqual(misfits, [], `${locale}: settings that do not fit a narrow phone`);
    await narrow.context().close();
  }
  step('phone: the settings fit a narrow phone in every language');

  // What is pressed answers at once: its own background changes, and only while it is pressed.
  const pressed = await open({ ...devices['iPhone 13'], locale: 'he-IL' }, 'pressing');
  await pressed.goto(url);
  const shade = (target) => target.evaluate((element) => getComputedStyle(element).boxShadow);
  for (const target of [
    pressed.locator('nav li button').first(),
    pressed.getByRole('tab').last(),
    pressed.getByRole('button', { name: 'תפריט' }),
    pressed.locator('footer a').first(),
  ]) {
    await target.scrollIntoViewIfNeeded();
    const atRest = await shade(target);
    await target.hover();
    await pressed.mouse.down();
    assert.match(await shade(target), /inset/);
    await pressed.mouse.move(1, 1);
    await pressed.mouse.up();
    assert.equal(await shade(target), atRest);
  }
  await pressed.context().close();
  step('phone: what is pressed answers');

  // About and privacy, opened from the settings, lead back to them; the X closes both.
  const nested = await open({ ...devices['iPhone 13'], locale: 'he-IL' }, 'back to settings');
  await nested.goto(url);
  const window_ = (name) => nested.getByRole('dialog', { name });
  const settingsWindow = window_('הגדרות');
  for (const [row, title] of [
    ['אודות', /ברוכים הבאים/],
    ['פרטיות', 'פרטיות'],
  ]) {
    const opened = window_(title);
    const enter = async () => {
      await settingsWindow.getByText(row, { exact: true }).click();
      await opened.waitFor();
    };
    await openSettings(nested);
    for (const leave of [
      () => opened.getByRole('button', { name: 'חזרה להגדרות' }).click(),
      () => nested.keyboard.press('Escape'),
    ]) {
      await enter();
      await leave();
      await opened.waitFor({ state: 'hidden' });
      await settingsWindow.waitFor();
    }
    await enter();
    await opened.getByRole('button', { name: 'סגירה' }).click();
    await nested.locator('dialog[open]').waitFor({ state: 'detached' });
    assert.equal(new URL(nested.url()).hash, '');
  }
  await nested.context().close();
  step('phone: about and privacy lead back to the settings, or close everything');

  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
  assert.deepEqual(problems, [], 'no page errors');
  console.log('\nSmoke test passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
