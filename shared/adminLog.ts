import { isRecord } from './isRecord';

/** What an admin can do that the log records, and nothing else. */
export const ADMIN_ACTIONS = [
  'channel-added',
  'channel-changed',
  'channel-removed',
  'channels-moved',
  'channels-saved',
  'report-handled',
  'message-shown',
  'message-removed',
] as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[number];

/** One line of the admin log: when, what and to what. Who did it is not recorded. */
export interface AdminLogEntry {
  at: number;
  action: AdminAction;
  /** The channel's name, how many channels, the start of a report's random id, or nothing. */
  subject: string;
}

const isAdminAction = (value: unknown): value is AdminAction =>
  ADMIN_ACTIONS.some((action) => action === value);

/** A line as stored or as sent, checked; null if it is not one. */
export function parseLogEntry(data: unknown): AdminLogEntry | null {
  if (!isRecord(data)) return null;
  const { at, action, subject } = data;
  if (typeof at !== 'number' || !Number.isFinite(at)) return null;
  if (!isAdminAction(action) || typeof subject !== 'string') return null;
  return { at, action, subject };
}
