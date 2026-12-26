import { isRecord } from '../shared/isRecord.ts';
import { canTell, issuesUnder, openIssue } from './issues.ts';
import { reportsSince, untold, warnings, type DayUse, type Measured } from './warnings.ts';

/**
 * Warns the owner before trouble: how close the day was to what is free, failures of the
 * server, and new reports. Run by .github/workflows/warnings.yml once a day; silent when there
 * is nothing to say. It reads counts alone, and prints no id: the log is public.
 *
 *   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node scripts/warn.ts
 */
const API = 'https://api.cloudflare.com/client/v4';
const LABEL = 'warning';
const WORKER = 'live-video-api';
/** The title of the KV storage and the name of the database (deploy-worker.yml). */
const STORAGE = 'live-video';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;

/** Asks Cloudflare. A failure names what was asked for in words, never by address. */
async function ask(what: string, path: string, body?: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(`${API}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => {
    throw new Error(`${what}: no answer`);
  });
  const answer: unknown = await response.json().catch(() => null);
  if (!response.ok || !isRecord(answer)) throw new Error(`${what}: answered ${response.status}`);
  return answer;
}

const records = (value: unknown) => (Array.isArray(value) ? value.filter(isRecord) : []);

function numberIn(what: string, value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  throw new Error(`${what}: an answer of an unknown shape`);
}

const now = Date.now();
const day = (time: number) => new Date(time).toISOString().slice(0, 10);
const yesterday = day(now - 24 * 60 * 60 * 1000);

const ANALYTICS = `query ($account: string!, $day: Date!, $start: Time!, $end: Time!, $worker: string!) {
  viewer { accounts(filter: { accountTag: $account }) {
    all: workersInvocationsAdaptive(limit: 1, filter: { datetime_geq: $start, datetime_lt: $end }) {
      sum { requests }
    }
    own: workersInvocationsAdaptive(limit: 1, filter: { scriptName: $worker, datetime_geq: $start, datetime_lt: $end }) {
      sum { errors }
    }
    database: d1AnalyticsAdaptiveGroups(limit: 1, filter: { date_geq: $day, date_leq: $day }) {
      sum { rowsRead rowsWritten }
    }
    storage: kvOperationsAdaptiveGroups(limit: 100, filter: { date_geq: $day, date_leq: $day }) {
      sum { requests }
      dimensions { actionType }
    }
  } }
}`;

/** Yesterday's use of the whole account, which is what the free plan counts, and our crashes. */
async function readAnalytics(): Promise<{ use: DayUse; crashes: number }> {
  const what = 'Daily use';
  const variables = {
    account,
    day: yesterday,
    start: `${yesterday}T00:00:00Z`,
    end: `${day(now)}T00:00:00Z`,
    worker: WORKER,
  };
  const { data } = await ask(what, '/graphql', { query: ANALYTICS, variables });
  const viewer = isRecord(data) && isRecord(data.viewer) ? data.viewer : {};
  const [found] = records(viewer.accounts);
  if (!found) throw new Error(`${what}: the token lacks "Account Analytics: Read"`);
  // A day with nothing in it has no row.
  const sum = (rows: unknown, field: string) =>
    records(rows).reduce((total, row) => {
      const value = isRecord(row.sum) ? row.sum[field] : 0;
      return total + numberIn(what, value);
    }, 0);
  const operations = (type: string) =>
    sum(
      records(found.storage).filter(
        (row) => isRecord(row.dimensions) && row.dimensions.actionType === type,
      ),
      'requests',
    );
  return {
    use: {
      requests: sum(found.all, 'requests'),
      kvReads: operations('read'),
      kvWrites: operations('write'),
      kvDeletes: operations('delete'),
      kvLists: operations('list'),
      rowsRead: sum(found.database, 'rowsRead'),
      rowsWritten: sum(found.database, 'rowsWritten'),
    },
    crashes: sum(found.own, 'errors'),
  };
}

async function readDatabase() {
  const what = 'The database';
  const path = `/accounts/${account}/d1/database`;
  const { result } = await ask(what, `${path}?name=${STORAGE}`);
  const id = records(result).find((item) => item.name === STORAGE)?.uuid;
  if (typeof id !== 'string') throw new Error(`${what}: not found`);
  const sql = 'SELECT COALESCE(SUM(count), 0) AS n FROM failures WHERE day = ?1';
  const [about, answer] = await Promise.all([
    ask(what, `${path}/${id}`),
    ask(what, `${path}/${id}/query`, { sql, params: [yesterday] }),
  ]);
  const [row] = records(records(answer.result)[0]?.results);
  return {
    databaseBytes: numberIn(what, isRecord(about.result) ? about.result.file_size : null),
    failures: numberIn(what, row?.n),
  };
}

/** Counts the new reports by the names of their keys; what they say is not read. */
async function countReports() {
  const what = 'The reports';
  const path = `/accounts/${account}/storage/kv/namespaces`;
  const { result } = await ask(what, `${path}?per_page=100`);
  const id = records(result).find((item) => item.title === STORAGE)?.id;
  if (typeof id !== 'string') throw new Error(`${what}: not found`);
  const keys = await ask(what, `${path}/${id}/keys?prefix=report:&limit=1000`);
  return reportsSince(
    records(keys.result).map((key) => key.name),
    now,
  );
}

/** What one part measured, or undefined, said in the log, when it could not. */
async function attempt<T>(part: Promise<T>, onFailure: () => void): Promise<T | undefined> {
  try {
    return await part;
  } catch (error) {
    onFailure();
    console.log(`::warning::${error instanceof Error ? error.message : 'Failed'}`);
    return undefined;
  }
}

if (!token || !account) {
  console.log('::notice::Cloudflare secrets are not set; nothing to measure.');
} else {
  // One part that cannot be read does not silence the others. The analytics need a permission
  // the token may not have, which is no failure; the other two fail the run, and GitHub mails.
  const fail = () => {
    process.exitCode = 1;
  };
  const [analytics, database, reports] = await Promise.all([
    attempt(readAnalytics(), () => undefined),
    attempt(readDatabase(), fail),
    attempt(countReports(), fail),
  ]);
  const measured: Measured = {
    use: analytics?.use,
    databaseBytes: database?.databaseBytes,
    failures: (database?.failures ?? 0) + (analytics?.crashes ?? 0),
    reports,
  };
  console.log(JSON.stringify(measured));
  const list = warnings(measured);
  if (list.length > 0 && canTell()) {
    for (const { title, body } of untold(list, issuesUnder(LABEL), now))
      openIssue(LABEL, title, body);
  }
}
