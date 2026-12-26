import { expect, it } from 'vitest';
import { ADMIN_ACTIONS } from '../../shared/adminLog';
import { logText } from './logText';

it('says every action in words of its own', () => {
  const lines = ADMIN_ACTIONS.map((action) => logText({ at: 0, action, subject: '7' }));
  expect(new Set(lines).size).toBe(ADMIN_ACTIONS.length);
  for (const line of lines) expect(line).toMatch(/[א-ת]/);
});
