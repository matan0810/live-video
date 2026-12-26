import type { AdminLogEntry } from '../../shared/adminLog';

/** A line of the admin log in words. */
export function logText({ action, subject }: AdminLogEntry): string {
  switch (action) {
    case 'channel-added':
      return `ערוץ נוסף: ${subject}`;
    case 'channel-changed':
      return `ערוץ עודכן: ${subject}`;
    case 'channel-removed':
      return `ערוץ נמחק: ${subject}`;
    case 'channels-moved':
      return 'סדר הערוצים שונה';
    case 'channels-saved':
      return `הרשימה נשמרה עם ${subject} שינויים`;
    case 'report-handled':
      return `דיווח טופל (${subject})`;
    case 'message-shown':
      return 'הודעה למבקרים הוצגה';
    case 'message-removed':
      return 'ההודעה למבקרים הוסרה';
  }
}
