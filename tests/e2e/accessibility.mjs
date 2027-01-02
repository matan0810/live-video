// Accessibility test: axe-core's rules (contrast, names, roles, headings, landmarks) on every
// screen, in both themes, from a desktop to the smallest phone; and that no screen is wider
// than the window. It builds the site for itself, with a simulated Worker, so it reaches the
// account and the admin area too. A new screen gets a line in SCREENS or ADMIN_SCREENS.
//
//   npm run e2e:a11y

import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const CHANNELS = JSON.parse(
  await readFile(new URL('../fixtures/channels.json', import.meta.url), 'utf8'),
);
const SAVED_AT = '2026-12-01T00:00:00.000Z';
const ACCOUNT = { token: 't'.repeat(43), name: 'Dana', code: 'aaaa-bbbb-cccc', isAdmin: true };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*',
};
const REPORT = {
  id: '9999999999999-00000000-0000-4000-8000-000000000000',
  createdAt: SAVED_AT,
  channelId: CHANNELS[0].id,
  channelName: CHANNELS[0].name,
  reason: 'not-working',
  note: 'נתקע אחרי דקה',
};
/** A daily check with links in every state. */
const STATES = ['ok', 'limited', 'problems', 'down', 'abroad'];
const STATUS = {
  checkedAt: SAVED_AT,
  from: 'השרת',
  channels: CHANNELS.map((channel, index) => ({
    id: channel.id,
    name: channel.name,
    sources: channel.sources.map((source, at) => ({
      url: source,
      state: STATES[(index + at) % STATES.length],
      detail: 'HTTP 404',
      problems: [],
    })),
  })),
};
const ANSWERS = {
  '/channels': { channels: CHANNELS, savedAt: SAVED_AT },
  '/me': { code: ACCOUNT.code, isAdmin: true },
  '/me/sources': {
    overrides: { [CHANNELS[0].id]: ['https://own.example/live.m3u8'] },
    providerUrl: 'https://own-server.example',
    providerToken: 'a-key',
  },
  '/overrides': {
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    overrides: { [CHANNELS[0].id]: ['https://given.example/live.m3u8'] },
  },
  '/message': {
    message: {
      he: 'הלילה בין שתיים לשלוש ייתכנו הפסקות קצרות בשידורים בגלל עבודות תחזוקה. תודה על הסבלנות.',
      en: 'Short breaks are possible tonight between two and three, for maintenance. Thank you.',
      until: Date.now() + 86_400_000,
    },
  },
  '/admin/uses': {
    uses: ['visit', 'tv', 'radio', 'recording', 'multi-view', 'big-screen'].map((use, at) => ({
      use,
      week: 1234 - at,
      month: 12345 - at,
    })),
  },
  '/admin/system': {
    system: {
      version: '2.27.0',
      deployedAt: Date.parse(SAVED_AT),
      databaseBytes: 90_112,
      failures: 3,
      lastFailure: '2026-12-26',
    },
  },
  '/admin/reports': { reports: [REPORT] },
  '/admin/link-status': { status: STATUS },
  '/admin/message': { message: null },
  '/admin/log': {
    log: [
      { at: Date.parse(SAVED_AT), action: 'channel-changed', subject: CHANNELS[0].name },
      { at: Date.parse(SAVED_AT), action: 'channel-removed', subject: 'A channel '.repeat(8) },
      { at: Date.parse(SAVED_AT), action: 'report-handled', subject: '1a2b3c4d' },
    ],
  },
};

/** The report button's name, in each language of the test. */
const REPORT_NAME = /^(דיווח|Report|Signaler|Сообщить)/;

/** The button of a link of one's own, in the message that the channel is unavailable. */
const OWN_LINK_NAME = /^(קישור משלי|My own link|Mon lien|Своя ссылка)$/;

const MULTI_VIEW_NAME = /^(צפייה מרובה|Multi-|Несколько)/;
const MULTI_VIEW_EXIT_NAME = /^(חזרה לערוץ|Back to one|Revenir|Вернуться)/;

const dialog = (page) => page.locator('dialog[open]');
const closeDialog = async (page) => {
  await page.keyboard.press('Escape');
  await dialog(page).waitFor({ state: 'detached' });
};
const openMenu = async (page) => {
  await page.locator('header button[aria-expanded]').click();
  await page.locator('header [role="group"]').waitFor();
};

/** The last button of its own in the header: the account's has a menu around it. */
const settingsButton = (page) => page.locator('header > button').last();

/** What opens each screen, from the one before it. */
const SCREENS = {
  'the start, with a message': async (page) => {
    await page.locator('nav li').first().waitFor();
    await page.locator('aside p[dir="auto"]').waitFor();
  },
  'the radio tab': async (page) => {
    await page.getByRole('tab').nth(1).click();
    await page.locator('nav li').first().waitFor();
  },
  'the wall of logos': async (page) => {
    await page.evaluate(() => localStorage.setItem('live-video:list-layout', '"logos"'));
    await page.reload();
    await page.locator('nav [data-layout="logos"]').first().waitFor();
  },
  'the last channel, waiting to be played': async (page) => {
    await page.evaluate(() => localStorage.setItem('live-video:active-channel', '"kan11"'));
    await page.reload();
    await page.locator('section button:has(svg)').first().waitFor();
    await page.locator('section video').waitFor({ state: 'attached' });
    assert.equal(await page.locator('section [role="alert"]').count(), 0);
  },
  'a channel that is unavailable': async (page) => {
    await page.evaluate(() => localStorage.setItem('live-video:list-layout', '"rows"'));
    await page.reload();
    await page.locator('nav li button').first().click();
    await page.getByRole('alert').first().waitFor();
  },
  'the report window': async (page) => {
    await page.getByRole('button', { name: REPORT_NAME }).first().click();
    await dialog(page).locator('textarea').waitFor();
  },
  'the window of a link of one’s own': async (page) => {
    await closeDialog(page);
    await page.getByRole('button', { name: OWN_LINK_NAME }).click();
    await dialog(page).locator('input').waitFor();
    await dialog(page).locator('input').fill('wrong');
    await page.keyboard.press('Enter');
    await dialog(page).getByRole('alert').waitFor();
  },
  'the settings': async (page) => {
    await closeDialog(page);
    await settingsButton(page).click();
    await dialog(page).waitFor();
  },
  'the window of one’s links': async (page) => {
    await dialog(page).locator('button[aria-haspopup="dialog"]').click();
    await dialog(page).last().locator('[data-state="ready"]').waitFor();
  },
  'a link of one’s own, to be changed': async (page) => {
    await dialog(page).last().locator('li button').click();
    await dialog(page).last().locator('li input').waitFor();
  },
  'the address and key of a personal server': async (page) => {
    await dialog(page).last().locator('section button').first().click();
    await dialog(page).last().locator('input[type="password"]').waitFor();
  },
  'choosing a channel to give a link': async (page) => {
    await dialog(page).last().locator(':scope > div > div > button').last().click();
    await dialog(page).last().locator('select').waitFor();
  },
  'the privacy text': async (page) => {
    await page.keyboard.press('Escape');
    await dialog(page).nth(1).waitFor({ state: 'detached' });
    await dialog(page).locator('section a').click();
    await dialog(page).last().locator('h3').nth(4).waitFor();
  },
  'the about window': async (page) => {
    await page.keyboard.press('Escape');
    await dialog(page).nth(1).waitFor({ state: 'detached' });
    await dialog(page).locator('section button').last().click();
    await dialog(page).locator('kbd').first().waitFor();
  },
  'several channels at once': async (page) => {
    // The X of the window on top closes the settings under it too.
    await dialog(page).last().locator(':scope > div > div > button').click();
    await dialog(page).waitFor({ state: 'detached' });
    await page.getByRole('button', { name: MULTI_VIEW_NAME }).first().click();
    await page.locator('nav li button').nth(2).click();
    await page.getByRole('button', { name: MULTI_VIEW_EXIT_NAME }).first().waitFor();
  },
  'TV mode': async (page) => {
    await page.getByRole('button', { name: MULTI_VIEW_EXIT_NAME }).first().click();
    await page.keyboard.press('b');
    await page.locator('html[data-big-screen]').waitFor();
  },
  'the account menu': async (page) => {
    await page.keyboard.press('b');
    await page.locator('html:not([data-big-screen])').waitFor();
    await openMenu(page);
  },
  'deleting the account': async (page) => {
    await settingsButton(page).click();
    await dialog(page).locator('button').last().click();
    await dialog(page).locator('input').waitFor();
  },
};
const SIGNED_OUT_SCREENS = {
  'the privacy page': async (page) => {
    await page.goto(`${page.url()}privacy.html`);
    await page.locator('main h1').first().waitFor();
  },
  'the start, signed out': async (page) => {
    await page.goBack();
    await page.locator('nav li').first().waitFor();
  },
  'signing in': async (page) => {
    await page.locator('header > div > button').click();
    await dialog(page).waitFor();
  },
  'a screen that broke': async (page) => {
    await page.route(/assets\/AdminPage[^/]*\.js/, (route) => route.abort());
    await page.goto(`${page.url().split('#')[0]}#/admin`);
    await page.locator('main h1').waitFor();
    await page.unroute(/assets\/AdminPage[^/]*\.js/);
  },
  'the admin area, signed out': async (page) => {
    await page.reload();
    await page.locator('main h1').getByText('מסך אדמין').waitFor();
  },
};
const adminNav = (page) => page.getByRole('navigation', { name: 'מסך אדמין' });
const openTab = (page, name) => adminNav(page).getByRole('button', { name }).click();
/** Beside the rest on a wide screen, and under "more" on a phone. */
const openMore = async (page, name) => {
  const more = adminNav(page).getByRole('button', { name: 'עוד' });
  if (!(await more.isVisible())) return openTab(page, name);
  await more.click();
  await page.getByRole('main').getByRole('button', { name }).click();
};
const ADMIN_SCREENS = {
  'the admin area': async (page) => {
    await page.goto(`${page.url().split('#')[0]}#/admin`);
    await page.getByText('נתקע אחרי דקה').waitFor();
  },
  'the admin area, the settings': async (page) => {
    await settingsButton(page).click();
    await dialog(page).waitFor();
  },
  'the admin area, the channels': async (page) => {
    await closeDialog(page);
    await openTab(page, 'ערוצים');
    await page.getByRole('searchbox').waitFor();
  },
  'the admin area, putting channels in order': async (page) => {
    await page.getByRole('button', { name: 'שינוי סדר הערוצים' }).click();
    await page
      .getByRole('button', { name: /שינוי מקום/ })
      .first()
      .waitFor();
  },
  'the admin area, a channel open': async (page) => {
    await page.getByRole('button', { name: 'סיום', exact: true }).click();
    await page.getByRole('main').getByRole('listitem').first().getByRole('button').click();
    await page.getByText('עוד פרטים').click();
    await page.getByLabel('תווית קצרה').waitFor();
  },
  'the admin area, replacing a link': async (page) => {
    await page.getByRole('button', { name: 'החלפה' }).first().click();
    await page.getByRole('textbox', { name: /^קישור חדש/ }).press('Enter');
    await page.getByRole('alert').waitFor();
  },
  'the admin area, changes to save': async (page) => {
    await page.getByLabel('שם', { exact: true }).fill('שם אחר');
    await page.getByRole('button', { name: 'שמירה', exact: true }).waitFor();
  },
  'the admin area, adding a channel': async (page) => {
    await page.goBack();
    await openTab(page, 'הוספה');
    await page.getByRole('textbox', { name: 'קישור, אתר או שם' }).waitFor();
  },
  'the admin area, the log': async (page) => {
    await openMore(page, 'יומן פעולות');
    await page.getByText('דיווח טופל (1a2b3c4d)').waitFor();
  },
  'the admin area, its use': async (page) => {
    await openMore(page, 'שימוש באתר');
    await page.getByText('פתחו את האתר').waitFor();
  },
  'the admin area, the system': async (page) => {
    await openMore(page, 'מצב המערכת');
    await page.getByText('3 ב-30 הימים האחרונים').waitFor();
  },
  'the admin area, writing a message': async (page) => {
    await openMore(page, 'הודעה למבקרים');
    await page.getByRole('button', { name: 'הסרת ההודעה' }).click();
    await page.getByRole('button', { name: 'להסיר? לחצו שוב' }).click();
    await page.getByRole('button', { name: 'הצגה באתר' }).waitFor();
  },
};

async function main() {
  const outDir = await mkdtemp(join(tmpdir(), 'onair-a11y-'));
  process.env.VITE_API_URL = 'https://api.example';
  await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } });
  const server = await preview({ build: { outDir }, preview: { port: 0 }, logLevel: 'silent' });
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  const problems = [];

  /** Notes every rule the page breaks as it stands. */
  const check = async (page, where) => {
    // Run by the test tool, not by the page: the page's own policy allows no such script.
    await page.evaluate(`${AXE};0`);
    const broken = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
      return violations.flatMap(({ id, nodes }) =>
        nodes.map((node) => `${id}: ${node.target.join(' ')} (${node.any[0]?.message ?? ''})`),
      );
    });
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    if (extra > 0) broken.push(`${extra}px wider than the window`);
    problems.push(...broken.map((problem) => `${where}: ${problem}`));
  };

  const visit = async (width, colorScheme, locale, screens, account = ACCOUNT) => {
    const tag = `${width}px ${colorScheme} ${locale}`;
    const context = await browser.newContext({
      viewport: { width, height: 800 },
      colorScheme,
      locale,
      // Contrast is measured on the final colours, not halfway through a fade.
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    await context.route(
      (target) => target.hostname !== 'localhost',
      (route) => {
        if (route.request().method() === 'OPTIONS')
          return route.fulfill({ status: 204, headers: CORS });
        const json = ANSWERS[new URL(route.request().url()).pathname];
        return json ? route.fulfill({ json, headers: CORS }) : route.abort();
      },
    );
    await context.addInitScript((signedIn) => {
      if (signedIn) localStorage.setItem('live-video:account', JSON.stringify(signedIn));
    }, account);
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (error) => problems.push(`${tag}: ${error.message}`));
    await page.goto(url);
    for (const [name, open] of Object.entries(screens)) {
      try {
        await open(page);
      } catch (error) {
        throw new Error(`${tag}, ${name}: ${error.message}`, { cause: error });
      }
      await check(page, `${tag}, ${name}`);
    }
    await context.close();
    console.log(`ok  ${tag}: ${Object.keys(screens).length} screens`);
  };

  await Promise.all([
    visit(1280, 'dark', 'he-IL', SCREENS),
    visit(1280, 'light', 'en-US', SCREENS),
    visit(390, 'light', 'he-IL', SCREENS),
    visit(360, 'dark', 'ru-RU', SCREENS),
    visit(320, 'light', 'fr-FR', SCREENS),
    // The admin area is in Hebrew alone.
    visit(1280, 'light', 'he-IL', ADMIN_SCREENS),
    visit(390, 'dark', 'he-IL', ADMIN_SCREENS),
    visit(320, 'light', 'he-IL', ADMIN_SCREENS),
    visit(320, 'dark', 'he-IL', SIGNED_OUT_SCREENS, null),
    visit(1280, 'light', 'he-IL', SIGNED_OUT_SCREENS, null),
  ]);

  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
  await rm(outDir, { recursive: true });
  assert.deepEqual([...new Set(problems)], [], 'every screen passes');
  console.log('\nAccessibility test passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
