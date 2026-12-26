import { execFileSync } from 'node:child_process';

/**
 * The issues the scheduled checks tell the owner with (warn.ts, uptime.ts), through GitHub's
 * own `gh`. The repository is public, so what they say is a dry signal: a number or a share,
 * and never what a viewer wrote, a channel, an address or an id.
 */
export interface Issue {
  number: number;
  title: string;
  isOpen: boolean;
  createdAt: number;
}

const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' }).trim();

/** Outside a workflow there is no one to tell. */
export const canTell = () => Boolean(process.env.GH_TOKEN && process.env.GH_REPO);

/** The issues under a label, open and closed, newest first. */
export function issuesUnder(label: string): Issue[] {
  const fields = 'number,title,state,createdAt';
  const list: { number: number; title: string; state: string; createdAt: string }[] = JSON.parse(
    gh('issue', 'list', '--label', label, '--state', 'all', '--limit', '200', '--json', fields),
  );
  return list.map(({ number, title, state, createdAt }) => ({
    number,
    title,
    isOpen: state === 'OPEN',
    createdAt: Date.parse(createdAt),
  }));
}

/** Opens an issue assigned to the owner, which GitHub tells them of on the phone. */
export function openIssue(label: string, title: string, body: string) {
  const [owner = ''] = (process.env.GH_REPO ?? '').split('/');
  gh('label', 'create', label, '--force', '--color', 'B60205');
  gh('issue', 'create', '--title', title, '--body', body, '--label', label, '--assignee', owner);
}

export const closeIssue = (number: number, comment: string) =>
  gh('issue', 'close', String(number), '--comment', comment);
