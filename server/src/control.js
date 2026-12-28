// The control room's data and buttons (page: public/control). One password, CONTROL_KEY; it is not a user account.
// It shows how much each person uses, never what they saved, ate, trained or asked.
import { ApiError, json, list, readJson } from './http.js';
import { hash, wipe } from './accounts.js';
import { dayNo, getSettings, limitsOf, monthOf, note, saveSettings } from './settings.js';

async function requireOwner(req, env) {
  const key = String(env.CONTROL_KEY || '');
  if (key.length < 20) throw new ApiError(503, 'control_off');   // no password, or one that can be guessed: the door stays shut
  const m = /^Bearer (.{1,200})$/.exec(req.headers.get('authorization') || '');
  if (!m || await hash(m[1]) !== await hash(key)) throw new ApiError(401, 'wrong_password');
}

const whole = max => v => Number.isInteger(v) && v >= 0 && v <= max, flag = v => typeof v === 'boolean', orNull = f => v => v === null || f(v);
const SETTINGS = { signups: flag, maxUsers: whole(10000), aiOn: flag, aiDay: whole(100000), aiMonth: whole(1e9), aiTotal: whole(1e10) };
const PERSON = { name: orNull(v => typeof v === 'string' && v.trim().length > 0 && v.length <= 60), blocked: flag, aiOn: orNull(flag), aiDay: orNull(whole(100000)), aiMonth: orNull(whole(1e9)) };
const COLUMN = { name: 'name', blocked: 'blocked', aiOn: 'ai_on', aiDay: 'ai_day', aiMonth: 'ai_month' };
async function changes(req, rules) {
  const { body } = await readJson(req, 4096), keys = Object.keys(body);
  if (!keys.length || !keys.every(k => Object.hasOwn(rules, k) && rules[k](body[k]))) throw new ApiError(400, 'bad_value');
  return body;
}
// what really changed, in plain words, for the What Happened list
const LABEL = { signups: 'new accounts', maxUsers: 'most accounts', aiOn: 'AI', aiDay: 'AI requests a day', aiMonth: 'AI cost a month', aiTotal: 'AI cost a month, everybody', name: 'name', blocked: 'blocked' };
const say = (k, v) => v === null ? 'general' : k === 'aiMonth' || k === 'aiTotal' ? '$' + (v / 1e6).toFixed(2) : k === 'blocked' ? (v ? 'yes' : 'no') : typeof v === 'boolean' ? (v ? 'on' : 'off') : v;
const words = (now, old) => Object.keys(now).filter(k => now[k] !== old[k]).map(k => `${LABEL[k]} → ${say(k, now[k])}`).join(', ');

async function overview(env) {
  const db = env.DB, today = dayNo(), now = Date.now(), set = await getSettings(db);
  const [users, usage, month, events, devices] = await db.batch([
    db.prepare(`SELECT u.id, u.name, u.created_at, u.last_seen, u.blocked, u.ai_on, u.ai_day, u.ai_month, CASE WHEN u.ai_used_day = ?1 THEN u.ai_used ELSE 0 END AS today,
      (SELECT group_concat(provider) FROM identities i WHERE i.user_id = u.id) AS via, coalesce(m.requests, 0) AS requests, coalesce(m.micros, 0) AS micros
      FROM users u LEFT JOIN ai_month m ON m.month = ?2 AND m.user_id = u.id ORDER BY micros DESC, u.last_seen DESC LIMIT 1000`).bind(today, monthOf()),
    db.prepare('SELECT day, model, sum(requests) AS requests, sum(failed) AS failed, sum(tok_in) AS tokIn, sum(tok_out) AS tokOut, sum(micros) AS micros FROM ai_usage WHERE day > ? GROUP BY day, model').bind(today - 30),
    db.prepare("SELECT requests, micros FROM ai_month WHERE month = ? AND user_id = ''").bind(monthOf()),
    db.prepare('SELECT e.at, e.kind, e.text, e.user_id AS userId, u.name FROM events e LEFT JOIN users u ON u.id = e.user_id ORDER BY e.id DESC LIMIT 50'),
    db.prepare("SELECT coalesce(app, 'unknown') AS app, count(*) AS n FROM sessions WHERE expires_at > ? GROUP BY 1 ORDER BY n DESC LIMIT 20").bind(now),
  ]);
  return json({
    now, today, month: monthOf(), settings: set,
    ready: { ai: !!env.ANTHROPIC_API_KEY, google: list(env.GOOGLE_CLIENT_IDS).length > 0, apple: list(env.APPLE_CLIENT_IDS).length > 0 },
    dbBytes: (users.meta && users.meta.size_after) || 0,
    total: month.results[0] || { requests: 0, micros: 0 }, usage: usage.results, events: events.results, devices: devices.results,
    users: users.results.map(u => ({ id: u.id, name: u.name, via: u.via, createdAt: u.created_at, lastSeen: u.last_seen, blocked: !!u.blocked, today: u.today, requests: u.requests, micros: u.micros,
      own: { aiOn: u.ai_on == null ? null : !!u.ai_on, aiDay: u.ai_day, aiMonth: u.ai_month }, limits: limitsOf(u, set) })),
  });
}

async function person(env, id) {
  const db = env.DB;
  const [usage, devices, records] = await db.batch([
    db.prepare('SELECT day, sum(requests) AS requests, sum(failed) AS failed, sum(tok_in) AS tokIn, sum(tok_out) AS tokOut, sum(micros) AS micros FROM ai_usage WHERE user_id = ? AND day > ? GROUP BY day').bind(id, dayNo() - 30),
    db.prepare("SELECT coalesce(app, 'unknown') AS app, count(*) AS n FROM sessions WHERE user_id = ? AND expires_at > ? GROUP BY 1").bind(id, Date.now()),
    db.prepare('SELECT count(value) AS n, coalesce(sum(length(value)), 0) AS chars FROM records WHERE user_id = ?').bind(id),
  ]);
  return json({ usage: usage.results, devices: devices.results, records: records.results[0].n, chars: records.results[0].chars });
}

export async function control(req, env, url) {
  await requireOwner(req, env);
  const db = env.DB, path = url.pathname.slice('/control/api'.length), at = req.method + ' ' + path;
  if (at === 'GET /overview') return overview(env);
  if (at === 'PATCH /settings') {
    const c = await changes(req, SETTINGS);
    const old = await getSettings(db), said = words(c, old);
    await saveSettings(db, { ...old, ...c }).run(); if (said) await note(env, 'control', 'General: ' + said);
    return json({ ok: true });
  }
  const m = /^\/users\/([0-9a-f-]{36})(\/signout)?$/.exec(path);
  if (!m) throw new ApiError(404, 'not_found');
  const id = m[1];
  const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  if (!u) throw new ApiError(404, 'no_user');
  if (m[2]) {
    if (req.method !== 'POST') throw new ApiError(404, 'not_found');
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run(); await note(env, 'control', 'Signed out everywhere', id);
  } else if (req.method === 'GET') return person(env, id);
  else if (req.method === 'PATCH') {
    const c = await changes(req, PERSON), keys = Object.keys(c);
    await db.prepare(`UPDATE users SET ${keys.map(k => COLUMN[k] + ' = ?').join(', ')} WHERE id = ?`).bind(...keys.map(k => typeof c[k] === 'boolean' ? +c[k] : typeof c[k] === 'string' ? c[k].trim() : c[k]), id).run();
    const said = words(c, { name: u.name, blocked: !!u.blocked, aiOn: u.ai_on == null ? null : !!u.ai_on, aiDay: u.ai_day, aiMonth: u.ai_month });
    if (said) await note(env, 'control', said, id);
  } else if (req.method === 'DELETE') { await wipe({ id }, env); await note(env, 'control', 'An account was deleted'); }
  else throw new ApiError(404, 'not_found');
  return json({ ok: true });
}
