import { isRecord } from '../../shared/isRecord';

/**
 * The few calls of a SQL database the Worker makes: Cloudflare's D1 has exactly this shape,
 * and the tests hand in Node's SQLite behind the same one (`worker/test/sqlite.ts`).
 */
export type Value = string | number | null;

export interface Statement {
  bind(...values: Value[]): Statement;
  first(): Promise<unknown>;
  run(): Promise<unknown>;
  all(): Promise<{ results: unknown[]; meta?: unknown }>;
}

export interface Sql {
  prepare(query: string): Statement;
  /** Runs the statements in one transaction: all or none. */
  batch(statements: Statement[]): Promise<unknown>;
}

export async function first(statement: Statement): Promise<Record<string, unknown> | null> {
  const row = await statement.first();
  return isRecord(row) ? row : null;
}
