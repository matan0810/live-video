import { BODY_BYTES, DAY_MS } from '../../shared/limits';
import { MESSAGE_FIELDS, parseMessageInput, parseSiteMessage } from '../../shared/siteMessage';
import { logChanges } from './adminLog';
import { requireAdmin } from './admins';
import type { Env } from './env';
import { HttpError, json, onlyFields, readJson } from './http';
import { first } from './sql';

/** GET /message: what the admin tells everyone now, or null. */
export async function readMessage(env: Env, now = Date.now()) {
  const row = await first(
    env.DB.prepare('SELECT he, en, until FROM site_message WHERE until > ?1').bind(now),
  );
  return json({ message: parseSiteMessage(row) }, 200, { 'Cache-Control': 'public, max-age=60' });
}

/** PUT /admin/message: puts a message up in place of the one before it. */
export async function putMessage(request: Request, env: Env, now = Date.now()) {
  await requireAdmin(request, env);
  const input = parseMessageInput(
    onlyFields(await readJson(request, BODY_BYTES.message), MESSAGE_FIELDS),
  );
  if (!input) throw new HttpError(400, 'Invalid message');
  const { he, en, days } = input;
  const until = now + days * DAY_MS;
  await env.DB.prepare(
    'INSERT OR REPLACE INTO site_message (id, he, en, until) VALUES (1, ?1, ?2, ?3)',
  )
    .bind(he, en, until)
    .run();
  await logChanges(env, [{ action: 'message-shown', subject: '' }]);
  return json({ message: { he, en, until } });
}

/** DELETE /admin/message: takes it down before its time. */
export async function removeMessage(request: Request, env: Env) {
  await requireAdmin(request, env);
  await env.DB.prepare('DELETE FROM site_message').run();
  await logChanges(env, [{ action: 'message-removed', subject: '' }]);
  return json({ message: null });
}
