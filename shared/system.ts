import { isRecord } from './isRecord';

/** How the server is doing, for the admin area: numbers and dates alone. */
export interface SystemStatus {
  /** The version the server was deployed from, and when; null when it does not know. */
  version: string | null;
  deployedAt: number | null;
  databaseBytes: number | null;
  /** Requests that failed through the server's own fault, over the days they are kept. */
  failures: number;
  /** The last day one failed, e.g. "2026-12-26". */
  lastFailure: string | null;
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const isDay = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value));

/** What could not be known, or is of another shape, is null; without the count it is no answer. */
export function parseSystemStatus(data: unknown): SystemStatus | null {
  if (!isRecord(data) || !isCount(data.failures)) return null;
  const { version, deployedAt, databaseBytes, failures, lastFailure } = data;
  return {
    version: typeof version === 'string' && /^\d+\.\d+\.\d+$/.test(version) ? version : null,
    deployedAt: isCount(deployedAt) && deployedAt > 0 ? deployedAt : null,
    databaseBytes: isCount(databaseBytes) ? databaseBytes : null,
    failures,
    lastFailure: isDay(lastFailure) ? lastFailure : null,
  };
}
