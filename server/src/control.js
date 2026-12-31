// The control room's data and buttons (page: public/control). One password, CONTROL_KEY; it is not a user account.
// It shows how much each person uses, never what they saved, ate, trained or asked.
import { ApiError, json, list, readJson } from './http.js';
import { copySince, DECIDED, hash, mine, wipe } from './accounts.js';
import { reported, removeReported } from './social.js';
import { aiIsOn, bonusOf, dayNo, getSettings, KINDS, limitsOf, monthOf, note, readAll, saveSettings, usedUp } from './settings.js';
import { countLost, FAST } from './ai.js';
import { KEEP } from './tidy.js';
import { BRAKES } from './brakes.js';
import { addDevice, devices, dropDevice } from './alerts.js';

async function requireOwner(req, env) {
  const key = String(env.CONTROL_KEY || '').trim().normalize('NFC');
  if (key.length < 20) throw new ApiError(503, 'control_off');   // no password, or one that can be guessed: the door stays shut
  const m = /^Bearer (.{1,2000})$/.exec(req.headers.get('authorization') || ''); let said = m ? m[1] : '';
  try { said = decodeURIComponent(said).trim().normalize('NFC'); } catch {}   // the page sends it encoded: a header cannot carry Greek letters
  if (!m || await hash(said) !== await hash(key)) throw new ApiError(401, 'wrong_password');
}

const whole = max => v => Number.isInteger(v) && v >= 0 && v <= max, flag = v => typeof v === 'boolean', orNull = f => v => v === null || f(v);
const text = max => v => typeof v === 'string' && v.length <= max;
const SETTINGS = { signups: flag, maxUsers: whole(10000), aiOn: flag, aiDay: whole(100000), aiMonth: whole(1e9), aiTotal: whole(1e10), aiDayTotal: whole(1e10), syncOn: flag, syncDay: whole(1e6), hubOn: flag,
  pausedUntil: whole(4e12), aiNeedsOk: flag, smart: flag, saverAt: whole(100), notice: text(300), noticeEl: text(300) };
const PERSON = { label: orNull(v => typeof v === 'string' && v.trim().length > 0 && v.length <= 60), memo: orNull(text(500)), blocked: flag, aiOn: orNull(flag), aiDay: orNull(whole(100000)), aiMonth: orNull(whole(1e9)) };
const COLUMN = { label: 'label', memo: 'memo', blocked: 'blocked', aiOn: 'ai_on', aiDay: 'ai_day', aiMonth: 'ai_month', waiting: 'waiting' };
async function changes(req, rules) {
  const { body } = await readJson(req, 4096), keys = Object.keys(body);
  if (!keys.length || !keys.every(k => Object.hasOwn(rules, k) && rules[k](body[k]))) throw new ApiError(400, 'bad_value');
  return body;
}
// what really changed, in plain words, for the Activity list
const LABEL = { signups: 'new accounts', maxUsers: 'most accounts', aiOn: 'AI', aiDay: 'AI requests a day', aiMonth: 'AI cost a month', aiTotal: 'AI cost a month, everybody', aiDayTotal: 'AI cost a day, everybody', syncOn: 'online copy', syncDay: 'online copy, changes a day', hubOn: 'Social Hub', label: 'your name for them', blocked: 'blocked', memo: 'your note',
  pausedUntil: 'AI pause', aiNeedsOk: 'new people wait for your OK', smart: 'smart AI models', saverAt: 'budget saver', notice: 'message to everybody', noticeEl: 'message in Greek' };
const usd = v => '$' + (v / 1e6).toFixed(2);
const say = (k, v) => k === 'memo' ? (v ? 'changed' : 'removed') : k === 'notice' || k === 'noticeEl' ? (v ? `"${v.slice(0, 80)}"` : 'removed') : v === null ? (k === 'label' ? 'removed' : 'general') : k === 'aiDayTotal' && !v ? 'no limit' : k === 'aiMonth' || k === 'aiTotal' || k === 'aiDayTotal' ? usd(v)
  : k === 'pausedUntil' ? (v > Date.now() ? 'until ' + new Date(v).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'ended') : k === 'saverAt' ? (v ? `from ${v}%` : 'off')
  : k === 'blocked' || k === 'aiNeedsOk' ? (v ? 'yes' : 'no') : typeof v === 'boolean' ? (v ? 'on' : 'off') : v;
const words = (now, old) => Object.keys(now).filter(k => LABEL[k] && now[k] !== old[k]).map(k => `${LABEL[k]} → ${say(k, now[k])}`).join(', ');

// a change, noted in plain words together with what is needed to take it back
const personNow = u => ({ label: u.label, memo: u.memo, blocked: !!u.blocked, aiOn: u.ai_on == null ? null : !!u.ai_on, aiDay: u.ai_day, aiMonth: u.ai_month, waiting: !!u.waiting });
const some = (o, keys) => Object.fromEntries(keys.map(k => [k, o[k]]));
async function change(env, u, c, before = '') {
  const db = env.DB, old = u ? personNow(u) : await getSettings(db), keys = Object.keys(c).filter(k => c[k] !== old[k]);
  if (!keys.length) return;
  if (u) await db.prepare(`UPDATE users SET ${keys.map(k => COLUMN[k] + ' = ?').join(', ')} WHERE id = ?`).bind(...keys.map(k => typeof c[k] === 'boolean' ? +c[k] : c[k]), u.id).run();
  else await saveSettings(db, some(c, keys)).run();
  const said = u && u.waiting && c.waiting === false && c.aiOn !== false ? 'You said OK to the AI' : words(some(c, keys), old);
  await note(env, 'control', before + (u ? '' : 'General: ') + said, u ? u.id : null, { was: some(old, keys), now: some(c, keys) });
}
async function undo(env, id) {
  const e = await env.DB.prepare("SELECT * FROM events WHERE id = ? AND kind = 'control' AND undo IS NOT NULL").bind(id).first(); if (!e) throw new ApiError(404, 'no_undo');
  const { was, now } = JSON.parse(e.undo), u = e.user_id ? await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(e.user_id).first() : null; if (e.user_id && !u) throw new ApiError(404, 'no_user');
  const old = u ? personNow(u) : await getSettings(env.DB);
  if (Object.keys(now).some(k => old[k] !== now[k])) throw new ApiError(409, 'changed_since');   // only the last change of a thing can be taken back
  await change(env, u, was, 'Undone. '); await env.DB.prepare('UPDATE events SET undo = NULL WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

const ready = env => ({ ai: !!env.ANTHROPIC_API_KEY, google: list(env.GOOGLE_CLIENT_IDS).length > 0, apple: list(env.APPLE_CLIENT_IDS).length > 0 });
const EVENTS = 'SELECT e.id, e.at, e.kind, e.text, e.user_id AS userId, coalesce(u.label, u.name) AS name, e.undo IS NOT NULL AS undo, e.about IS NOT NULL AS about FROM events e LEFT JOIN users u ON u.id = e.user_id';

// Everything the pages need in one go. days: the period on screen; twice as many are sent, to compare with the period before.
// since: the owner's last visit, for "Since Your Last Visit".
async function overview(env, days, since) {
  // can it still write? If not, the page must open all the same, and say so
  let stuck = false; try { await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('opened', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(String(Date.now())).run(); await countLost(env); } catch (e) { stuck = usedUp(e) ? 'used' : true; console.error('stuck', e && e.message); }
  const db = env.DB, today = dayNo(), now = Date.now(), from = today - 2 * days;
  const last = new Date(now); last.setUTCDate(0);
  const all = await readAll(db, [
    db.prepare(`SELECT u.*, CASE WHEN u.ai_used_day = ?1 THEN u.ai_used ELSE 0 END AS today,
      (SELECT group_concat(provider) FROM identities i WHERE i.user_id = u.id) AS via, coalesce(m.requests, 0) AS requests, coalesce(m.micros, 0) AS micros
      FROM users u LEFT JOIN ai_month m ON m.month = ?2 AND m.user_id = u.id ORDER BY micros DESC, u.last_seen DESC LIMIT 1000`).bind(today, monthOf()),
    db.prepare('SELECT day, model, job, requests, failed, refused, tok_in AS tokIn, tok_out AS tokOut, micros, ms FROM ai_days WHERE day > ?').bind(from),
    db.prepare("SELECT month, requests, micros FROM ai_month WHERE month IN (?, ?) AND user_id = ''").bind(monthOf(), last.toISOString().slice(0, 7)),
    db.prepare(EVENTS + ' ORDER BY e.id DESC LIMIT 12'),
    db.prepare("SELECT coalesce(app, 'unknown') AS app, count(*) AS n FROM sessions WHERE expires_at > ? GROUP BY 1 ORDER BY n DESC LIMIT 20").bind(now),
    db.prepare('SELECT day, count(*) AS n FROM active_days WHERE day > ? GROUP BY day').bind(from),
    db.prepare('SELECT area, sum(requests) AS requests, sum(refused) AS refused, sum(errors) AS errors, sum(ms) AS ms FROM traffic WHERE day = ? GROUP BY area').bind(today),
    db.prepare("SELECT count(*) AS n FROM events WHERE kind = 'error' AND at > ?").bind(now - 864e5),
    db.prepare('SELECT count(*) AS n, coalesce(sum(micros), 0) AS micros FROM ai_holds'),
    db.prepare("SELECT kind, count(*) AS n FROM events WHERE kind IN ('error', 'ai', 'person') AND at > ? AND text NOT LIKE '%AI budget is used%' GROUP BY kind").bind(since || now),
    db.prepare('SELECT changes FROM copy_days WHERE day = ?').bind(today),
  ]);
  const [set, users, usage, months, events, devices, active, traffic, problems, held, news, copied] = all;
  const of = m => { const r = months.find(x => x.month === m); return { requests: r ? r.requests : 0, micros: r ? r.micros : 0 }; };
  return json({
    now, today, days, month: monthOf(), settings: set, aiIsOn: aiIsOn(set), stuck, fastModel: FAST, ready: ready(env),
    dbBytes: all.bytes, problems: problems[0].n,
    held: held[0], copied: (copied[0] || {}).changes || 0, news, total: of(monthOf()), lastMonth: of(last.toISOString().slice(0, 7)),
    usage, active, traffic, events, devices,
    users: users.map(u => ({ id: u.id, name: u.label || u.name, realName: u.name, via: u.via, createdAt: u.created_at, lastSeen: u.last_seen, blocked: !!u.blocked, waiting: !!u.waiting, memo: u.memo, agreedAt: u.agreed_at, copyAt: copySince(u), today: u.today, requests: u.requests, micros: u.micros, bonus: bonusOf(u),
      own: { aiOn: u.ai_on == null ? null : !!u.ai_on, aiDay: u.ai_day, aiMonth: u.ai_month, label: u.label }, limits: limitsOf(u, set) })),
  });
}

async function person(env, id) {
  const db = env.DB, from = dayNo() - 91;
  const [usage, devices, records, active, events, hub] = await db.batch([
    db.prepare('SELECT day, model, job, requests, failed, refused, tok_in AS tokIn, tok_out AS tokOut, micros, ms FROM ai_usage WHERE user_id = ? AND day > ?').bind(id, from),
    db.prepare("SELECT substr(token_hash, 1, 16) AS id, coalesce(app, 'unknown') AS app, created_at AS createdAt, used_at AS usedAt FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY used_at DESC LIMIT 50").bind(id, Date.now()),
    db.prepare('SELECT count(value) AS n, coalesce(sum(length(value)), 0) AS chars FROM records WHERE user_id = ?').bind(id),
    db.prepare('SELECT day FROM active_days WHERE user_id = ? AND day > ?').bind(id, from),
    db.prepare(EVENTS + ' WHERE e.user_id = ? ORDER BY e.id DESC LIMIT 20').bind(id),
    db.prepare("SELECT name, (SELECT count(*) FROM links WHERE user_id = ?1 AND state = 'friend') AS friends, (SELECT count(*) FROM posts WHERE user_id = ?1) AS posts FROM hubs WHERE user_id = ?1").bind(id),
  ]);
  return json({ usage: usage.results, devices: devices.results, records: records.results[0].n, chars: records.results[0].chars, active: active.results.map(r => r.day), events: events.results, hub: hub.results[0] || null });
}

async function traffic(env) {
  const db = env.DB, today = dayNo();
  const [hours, days] = await db.batch([
    db.prepare('SELECT day, hour, sum(requests) AS requests FROM traffic WHERE day > ? GROUP BY day, hour').bind(today - 28),
    db.prepare('SELECT day, area, sum(requests) AS requests, sum(refused) AS refused, sum(errors) AS errors, sum(ms) AS ms FROM traffic WHERE day > ? GROUP BY day, area').bind(today - 30),
  ]);
  return json({ hours: hours.results, days: days.results });
}

async function events(env, q) {
  const kind = KINDS.includes(q.get('kind')) ? q.get('kind') : null, before = Number.isInteger(+q.get('before')) && +q.get('before') > 0 ? +q.get('before') : 1e15;
  const r = await env.DB.prepare(`${EVENTS} WHERE e.id < ? ${kind ? 'AND e.kind = ?' : ''} ORDER BY e.id DESC LIMIT 51`).bind(...[before, kind].filter(x => x !== null)).all();
  return json({ events: r.results.slice(0, 50), more: r.results.length > 50 });
}

// The Safety page: is every brake in place, does somebody try things, and the owner's own list of rules to follow (ticks only; the texts are in the page)
const RULES = ['contact', 'legal', 'prepaid', 'twofactor', 'google', 'contracts', 'records', 'breach', 'risk', 'requests', 'apple', 'stores', 'medical'];
async function safety(env) {
  const db = env.DB, now = Date.now(), today = dayNo();
  const [tried, people, gone, tidied, shut, rules] = await db.batch([
    db.prepare("SELECT day, area, sum(refused) AS n FROM traffic WHERE area IN ('door', 'signin') AND day > ? GROUP BY day, area").bind(today - 30),
    db.prepare('SELECT count(agreed_at) AS agreed, count(*) - count(agreed_at) AS notAgreed, count(copy_at) AS copies, (SELECT count(*) FROM hubs) AS hubs, coalesce(sum(max(last_seen, created_at) < ?), 0) AS unused FROM users').bind(now - 365 * 864e5),
    db.prepare('SELECT count(*) AS n, coalesce(sum(blocked), 0) AS blocked FROM gone'), db.prepare("SELECT value FROM settings WHERE key = 'tidy'"),
    db.prepare('SELECT substr(who, 1, 16) AS id, until FROM gone WHERE blocked = 1 AND until > ? ORDER BY until DESC LIMIT 50').bind(now), db.prepare("SELECT value FROM settings WHERE key = 'rules'"),
  ]);
  const at = area => tried.results.filter(r => r.area === area).map(r => ({ day: r.day, n: r.n }));
  return json({ door: at('door'), signin: at('signin'), people: people.results[0], gone: { ...gone.results[0], shut: shut.results.map(r => ({ id: r.id, at: r.until - DECIDED })) }, tidiedAt: +(tidied.results[0] || {}).value || 0, keep: KEEP, origins: list(env.ALLOWED_ORIGINS),
    brakes: BRAKES.every(k => !!env[k]), rules: Object.fromEntries(Object.entries(JSON.parse((rules.results[0] || {}).value || '{}')).filter(([k]) => RULES.includes(k)).map(([k, at]) => [k, at])) });
}
async function tick(req, env) {
  const { body } = await readJson(req, 1024); if (!RULES.includes(body.id) || typeof body.done !== 'boolean') throw new ApiError(400, 'bad_value');
  await saveSettings(env.DB, { [body.id]: body.done ? Date.now() : null }, 'rules').run();
  return json({ ok: true });
}

// "Run a Check": asks everything the server depends on whether it works right now. None of it costs money.
async function check(env) {
  const timed = async (id, f) => { const t = Date.now(); try { const said = await f(); return { id, ok: true, ms: Date.now() - t, said: said || null }; } catch (e) { return { id, ok: false, ms: Date.now() - t, said: String((e && e.message) || e).slice(0, 200) }; } };
  const get = async (url, headers) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('status ' + r.status); return r.json(); };
  const is = ready(env);
  return json({ checks: await Promise.all([
    timed('db', async () => { await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('check', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(String(Date.now())).run(); }),
    is.ai ? timed('claude', async () => { const have = (await get('https://api.anthropic.com/v1/models?limit=100', { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' })).data.map(m => m.id); if (!have.includes(FAST)) throw new Error('the key works, but cannot use ' + FAST); }) : { id: 'claude', ok: false, ms: 0, said: 'off' },
    is.google ? timed('google', async () => { if (!(await get('https://www.googleapis.com/oauth2/v3/certs')).keys.length) throw new Error('no keys'); }) : { id: 'google', ok: false, ms: 0, said: 'off' },
  ]) });
}

export async function control(req, env, url) {
  await requireOwner(req, env);
  const db = env.DB, path = url.pathname.slice('/control/api'.length), at = req.method + ' ' + path;
  if (at === 'GET /overview') return overview(env, [7, 30, 90].includes(+url.searchParams.get('days')) ? +url.searchParams.get('days') : 30, +url.searchParams.get('since') || 0);
  if (at === 'GET /traffic') return traffic(env);
  if (at === 'GET /events') return events(env, url.searchParams);
  if (at === 'GET /safety') return safety(env);
  if (at === 'PATCH /rules') return tick(req, env);
  if (at === 'POST /check') return check(env);
  if (at === 'GET /alerts') return json(await devices(env));
  if (at === 'POST /alerts') return json(await addDevice(env, (await readJson(req, 4096)).body));
  const drop = /^DELETE \/alerts\/([0-9a-f]{16})$/.exec(at); if (drop) { await dropDevice(env, drop[1]); return json({ ok: true }); }
  const back = /^POST \/events\/(\d{1,15})\/undo$/.exec(at); if (back) return undo(env, +back[1]);
  // what somebody reported in the Social Hub: the owner looks at it, and removes it. Everything else people write there stays closed to the control room
  const rep = /^(GET|DELETE) \/events\/(\d{1,15})\/reported$/.exec(at);
  if (rep) { const e = await db.prepare("SELECT about, user_id FROM events WHERE id = ? AND about IS NOT NULL").bind(+rep[2]).first(); if (!e) throw new ApiError(404, 'no_undo'); if (rep[1] === 'GET') return json({ what: await reported(db, e.about) });
    if (await removeReported(db, e.about)) await note(env, 'control', e.about.startsWith('post') ? 'Removed a post that was reported' : 'Removed a comment that was reported', e.user_id); return json({ ok: true }); }
  const lift = /^POST \/gone\/([0-9a-f]{16})\/lift$/.exec(at);   // somebody blocked who then deleted their account: only a code is left of them, and it may be a mistake
  if (lift) { const r = await db.prepare('UPDATE gone SET blocked = 0 WHERE substr(who, 1, 16) = ? AND blocked = 1 RETURNING who').bind(lift[1]).first(); if (!r) throw new ApiError(404, 'no_user'); await note(env, 'control', 'Somebody who was blocked and deleted their account may sign in again'); return json({ ok: true }); }
  if (at === 'POST /signout-all') { await db.prepare('DELETE FROM sessions').run(); await note(env, 'control', 'Everybody was signed out'); return json({ ok: true }); }
  if (at === 'PATCH /settings') {
    await change(env, null, await changes(req, SETTINGS)); return json({ ok: true });
  }
  const m = /^\/users\/([0-9a-f-]{36})(\/signout|\/extra|\/data)?$/.exec(path);
  if (!m) throw new ApiError(404, 'not_found');
  const id = m[1];
  const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  if (!u) throw new ApiError(404, 'no_user');
  if (m[2] === '/data' && req.method === 'GET') { await note(env, 'control', 'You saved a copy of what the server keeps about them', id); return mine(u, env); }   // for somebody who asks by mail
  if (m[2] && req.method !== 'POST') throw new ApiError(404, 'not_found');
  if (m[2] === '/signout') {   // one device (its id from the person page), or all of them
    const { body } = await readJson(req, 1024);
    if (body.device === undefined) { await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run(); await note(env, 'control', 'Signed out everywhere', id); }
    else if (!/^[0-9a-f]{16}$/.test(body.device)) throw new ApiError(400, 'bad_value');
    else { await db.prepare('DELETE FROM sessions WHERE user_id = ? AND substr(token_hash, 1, 16) = ?').bind(id, body.device).run(); await note(env, 'control', 'One device was signed out', id); }
  } else if (m[2] === '/extra') {   // a fresh day, or some more money for this month only
    const c = await changes(req, { today: v => v === true, bonus: v => Number.isInteger(v) && v > 0 && v <= 1e8 });
    if (c.today) await db.prepare('UPDATE users SET ai_used = 0 WHERE id = ?').bind(id).run();
    if (c.bonus) await db.prepare('UPDATE users SET ai_bonus = CASE WHEN ai_bonus_month = ?1 THEN ai_bonus ELSE 0 END + ?2, ai_bonus_month = ?1 WHERE id = ?3').bind(monthOf(), c.bonus, id).run();
    await note(env, 'control', [c.today && 'Got a fresh day of AI requests', c.bonus && `Got ${usd(c.bonus)} more for this month`].filter(Boolean).join(', '), id);
  } else if (req.method === 'GET') return person(env, id);
  else if (req.method === 'PATCH') {
    const c = await changes(req, PERSON); for (const k of ['label', 'memo']) if (typeof c[k] === 'string') c[k] = c[k].trim();
    await change(env, u, 'aiOn' in c && u.waiting ? { ...c, waiting: false } : c);   // yes or no: they no longer wait
  } else if (req.method === 'DELETE') { await wipe(id, env); await note(env, 'control', 'An account was deleted', id); }
  else throw new ApiError(404, 'not_found');
  return json({ ok: true });
}
