import { pathToFileURL } from 'node:url';
import { canTell, closeIssue, issuesUnder, openIssue } from './issues.ts';

/**
 * Is the site up? Run by .github/workflows/uptime.yml once a week. Down on every try, an issue
 * is opened; up again, the issue is closed. One outage is one issue. The address of the server
 * is in no log and no issue.
 *
 *   API_URL=… node scripts/uptime.ts
 */
const LABEL = 'site-down';
const SITE_URL = 'https://matan0810.github.io/live-video/';
const TRIES = 4;
const BETWEEN_MS = 45_000;

/** What is wrong with an answer, or undefined when it is as it should be. */
export type Check = (status: number, body: string) => string | undefined;

export const pageCheck: Check = (status, body) => {
  if (status !== 200) return `answered ${status}`;
  return body.includes('<div id="root">') ? undefined : 'answered with another page';
};

/** The server is up only when its database and its channel list are too (worker/src/failures.ts). */
export const healthCheck: Check = (status, body) =>
  status === 200 && body.includes('"ok":true') ? undefined : `answered ${status}`;

/** What to do with the outage's issue: open one, close the open one, or nothing. */
export function nextStep(isDown: boolean, isTold: boolean): 'open' | 'close' | 'none' {
  if (isDown === isTold) return 'none';
  return isDown ? 'open' : 'close';
}

export interface Target {
  name: string;
  url: string;
  check: Check;
}

export function targets(apiUrl: string | undefined): Target[] {
  const site = { name: 'The site', url: SITE_URL, check: pageCheck };
  if (!apiUrl) return [site];
  const url = `${apiUrl.replace(/\/+$/, '')}/health`;
  return [site, { name: 'The server', url, check: healthCheck }];
}

async function problemOf({ name, url, check }: Target): Promise<string[]> {
  const problem = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: 'no-store' })
    .then(async (answer) => check(answer.status, await answer.text()))
    .catch(() => 'did not answer');
  return problem ? [`${name} ${problem}.`] : [];
}

async function main() {
  const all = targets(process.env.API_URL);
  if (all.length === 1) console.log('::warning::API_URL is not set: only the site is checked.');
  let problems: string[] = [];
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    if (attempt > 1) await new Promise((done) => setTimeout(done, BETWEEN_MS));
    problems = (await Promise.all(all.map(problemOf))).flat();
    if (problems.length === 0) break;
    console.log(`Try ${attempt}: ${problems.join(' ')}`);
  }
  console.log(problems.length > 0 ? 'Down.' : 'Up.');
  if (!canTell()) return;

  const told = issuesUnder(LABEL).find((issue) => issue.isOpen);
  const step = nextStep(problems.length > 0, told !== undefined);
  if (step === 'open') {
    const body = `${problems.map((problem) => `- ${problem}`).join('\n')}

Asked ${TRIES} times over a few minutes. What to do: \`CLAUDE.md\`, section 9. This issue closes
itself at the first check that finds everything up again.`;
    openIssue(LABEL, 'The site is down', body);
  } else if (step === 'close' && told) closeIssue(told.number, 'Everything answers again.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
