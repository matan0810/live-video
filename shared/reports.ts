import { isHttpsUrl } from './channels/url';
import { withoutUnsafeCharacters } from './cleanText';
import { isRecord } from './isRecord';
import { REPORT_LIMITS } from './limits';

export const REPORT_REASONS = ['not-working', 'new-link', 'wrong-content', 'other'] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

/** The fields a viewer's report may have, and no others. */
export const REPORT_FIELDS = [
  'channelId',
  'channelName',
  'reason',
  'note',
  'suggestedUrl',
] as const;

/** What a viewer sends when reporting a problem with a channel. */
export interface ReportInput {
  channelId: string;
  channelName: string;
  reason: ReportReason;
  note?: string;
  suggestedUrl?: string;
}

/** A stored report, as the admin sees it. */
export interface Report extends ReportInput {
  id: string;
  createdAt: string;
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = withoutUnsafeCharacters(value);
  return cleaned.length > 0 && cleaned.length <= maxLength ? cleaned : null;
}

function isReportReason(value: unknown): value is ReportReason {
  return REPORT_REASONS.some((reason) => reason === value);
}

/** Validates untrusted report data. Returns null when anything is missing or malformed. */
export function parseReportInput(data: unknown): ReportInput | null {
  if (!isRecord(data)) return null;
  const { channelId, channelName, reason, note, suggestedUrl } = data;

  const cleanId = cleanText(channelId, REPORT_LIMITS.channelId);
  const cleanName = cleanText(channelName, REPORT_LIMITS.channelName);
  if (!cleanId || !cleanName || !isReportReason(reason)) return null;

  const report: ReportInput = { channelId: cleanId, channelName: cleanName, reason };

  if (note !== undefined && note !== '') {
    const cleanNote = cleanText(note, REPORT_LIMITS.note);
    if (!cleanNote) return null;
    report.note = cleanNote;
  }
  if (suggestedUrl !== undefined && suggestedUrl !== '') {
    const isValidUrl =
      isHttpsUrl(suggestedUrl) && suggestedUrl.length <= REPORT_LIMITS.suggestedUrl;
    if (!isValidUrl) return null;
    report.suggestedUrl = suggestedUrl;
  }
  return report;
}

/** A stored report as the admin API returns it, checked like a viewer's; null if malformed. */
export function parseReport(data: unknown): Report | null {
  if (!isRecord(data)) return null;
  const input = parseReportInput(data);
  const { id, createdAt } = data;
  if (!input || typeof id !== 'string' || typeof createdAt !== 'string') return null;
  if (Number.isNaN(Date.parse(createdAt))) return null;
  return { ...input, id, createdAt };
}
