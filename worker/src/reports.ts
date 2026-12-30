import { DAY_MS, REPORT_DAYS, REPORTS_LISTED, REPORTS_PER_DAY } from '../../shared/limits';
import { parseReportInput, type Report, type ReportInput } from '../../shared/reports';
import type { Env } from './env';
import { dayOf } from './failures';
import { tooMany } from './http';
import { first } from './sql';

/** Old reports remove themselves. */
const REPORT_TTL_SECONDS = (REPORT_DAYS * DAY_MS) / 1000;
const PREFIX = 'report:';
/** Before reports had a key each, they were one list under this key. */
const LEGACY_KEY = 'reports';
/** Newest-first order comes from the key itself: a descending time, then a random part. */
const REPORT_ID = /^\d{13}-[0-9a-f-]{36}$/;
const LATEST_TIME = 9_999_999_999_999;

export function isReportId(value: string) {
  return REPORT_ID.test(value);
}

function newReportId(now: number) {
  return `${String(LATEST_TIME - now).padStart(13, '0')}-${crypto.randomUUID()}`;
}

/** A stored report, checked again on the way out: KV content is never trusted blindly. */
function readStored(value: unknown): Report | null {
  if (typeof value !== 'object' || value === null) return null;
  const id = 'id' in value ? value.id : undefined;
  const createdAt = 'createdAt' in value ? value.createdAt : undefined;
  const input = parseReportInput(value);
  if (!input || typeof id !== 'string' || typeof createdAt !== 'string') return null;
  return { ...input, id, createdAt };
}

async function store(env: Env, report: Report) {
  await env.KV.put(`${PREFIX}${report.id}`, JSON.stringify(report), {
    expirationTtl: REPORT_TTL_SECONDS,
  });
}

/**
 * Counts one more report today, or refuses it until the day ends: many addresses together must
 * not use up KV's daily writes, which the admin's saves need. One statement, so two reports at
 * the same moment cannot both be the last.
 */
export async function takeReportOfToday(env: Env, now = Date.now()) {
  const taken = await first(
    env.DB.prepare(
      `INSERT INTO reports_sent (day, count) VALUES (?1, 1)
         ON CONFLICT (day) DO UPDATE SET count = count + 1 WHERE count < ?2 RETURNING count`,
    ).bind(dayOf(now), REPORTS_PER_DAY),
  );
  if (!taken) throw tooMany(Math.ceil((DAY_MS - (now % DAY_MS)) / 1000));
}

/**
 * Each report is its own KV entry, so two reports sent at the same moment cannot
 * overwrite each other, as they could when all reports were one list.
 */
export async function addReport(env: Env, input: ReportInput) {
  const now = Date.now();
  await store(env, { ...input, id: newReportId(now), createdAt: new Date(now).toISOString() });
}

/** Moves reports from the old single list to their own entries, once. */
async function migrateLegacy(env: Env) {
  const legacy = await env.KV.get<unknown[]>(LEGACY_KEY, 'json');
  if (!legacy) return;
  for (const item of Array.isArray(legacy) ? legacy : []) {
    const report = readStored(item);
    if (!report) continue;
    const time = Date.parse(report.createdAt);
    await store(env, { ...report, id: newReportId(Number.isNaN(time) ? Date.now() : time) });
  }
  await env.KV.delete(LEGACY_KEY);
}

export async function listReports(env: Env, without?: string): Promise<Report[]> {
  await migrateLegacy(env);
  const { keys } = await env.KV.list({ prefix: PREFIX, limit: REPORTS_LISTED });
  const reports = await Promise.all(
    keys
      // A just-deleted key can still be listed for a while: KV listings lag behind.
      .filter(({ name }) => name !== `${PREFIX}${without}`)
      .map(async ({ name }) => readStored(await env.KV.get(name, 'json'))),
  );
  return reports.filter((report) => report !== null);
}

/** The start of the id's random part, for the log: the rest of the id says when it was sent. */
export const shortReportId = (reportId: string) => reportId.slice(14, 22);

export async function removeReport(env: Env, reportId: string) {
  await env.KV.delete(`${PREFIX}${reportId}`);
  return listReports(env, reportId);
}
