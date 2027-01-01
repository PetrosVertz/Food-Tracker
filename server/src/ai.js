// Everybody's AI: the server holds the one Claude key; the app calls the server with its sign-in token instead.
// It speaks the language the app's Claude connection already speaks (js/platform/ai-provider.js: settings.aiBase.anthropic = <server>/ai).
// Before Claude is asked, the most a question can cost is set aside (ai_holds), in one step with the check of every limit; the real cost takes
// its place at the end. So many questions at once, a phone that hangs up or a deleted account cannot get past a limit.
// No question, answer or photo is ever stored or logged.
import { ApiError, readJson } from './http.js';
import { tell } from './alerts.js';
import { CONSENT, whoIs } from './accounts.js';
import { seldom } from './brakes.js';
import { aiIsOn, dayNo, limitsOf, monthOf, note } from './settings.js';

// dollars per million tokens = micros per token: [input, output, reused from cache, stored in cache for 5 minutes]. Checked 28 Dec 2026.
// Only these models can be used. A new one needs its price here first.
const PRICES = {
  'claude-haiku-5-5': { small: [0.1, 0.5, 0.01, 0.125], big: [0.5, 2.5, 0.05, 0.625], bigOver: 100000 },   // a prompt over 100,000 tokens costs more
  'claude-sonnet-5-5': { small: [2, 10, 0.1, 2.5] },
  'claude-sonnet-5-6': { small: [2, 10, 0.1, 2.5] },
};
export const FAST = 'claude-haiku-5-5';   // what everybody gets when the stronger models are off or the budget runs low
// which helper of the app asks (header x-job, the app's own task names); anything else is counted as 'other'
const JOBS = ['coach-food', 'coach-gym', 'coach-gym-live', 'coach-exam', 'coach-branches', 'coachkw', 'food-coach', 'food-suggest', 'food-meal', 'food-web', 'food-coach-photo', 'scan-photo', 'fridge', 'ai-test'];
// (a second try, a look into the app's own data, a checked answer and a correction belong to the helper that started them)
export const jobOf = name => { const j = String(name || '').toLowerCase().replace(/(-(tools|retry|fix|check))+$/, ''); return JOBS.includes(j) ? j : 'other'; };
const headers = env => ({ 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' });
const API = 'https://api.anthropic.com/v1/messages', EFFORT = ['low', 'medium', 'high'], PHOTO = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BODY = 3 * 1024 * 1024, MAX_TEXT = 400 * 1024, MAX_PHOTOS = 10, MAX_OUT = 12000;
export const AT_ONCE = 5;              // questions of one person that may run at the same moment
const SLACK = 10000;                   // a limit may be passed by one cent, never by more
const LOST = 10 * 60e3;                // a question that did not end by then never will

const rates = (model, tokens) => { const p = PRICES[model]; return p.big && tokens > p.bigOver ? p.big : p.small; };
export function costOf(model, u) {
  const n = k => +u[k] || 0, inp = n('input_tokens'), read = n('cache_read_input_tokens'), wrote = n('cache_creation_input_tokens'), out = n('output_tokens');
  const hour = Math.min(wrote, +(u.cache_creation && u.cache_creation.ephemeral_1h_input_tokens) || 0), r = rates(model, inp + read + wrote);   // kept for an hour: twice the input price
  return { in: inp + read + wrote, out, micros: Math.ceil(inp * r[0] + out * r[1] + read * r[2] + (wrote - hour) * r[3] + hour * r[0] * 2) };
}
// the most a question can be: a token is never less than one byte of text (symbols come close to that, words are three to five bytes), a photo at
// most about 5,000 tokens, a little for the frame around each message. And the least, to see when asking is pointless anyway
const FRAME = 100, sizeOf = (text, photos, lines) => FRAME + lines * 10 + text + photos * 5000, leastOf = text => text / 8;
// ...everything newly stored, and the longest answer allowed
const mostOf = (model, tokens, maxOut) => { const r = rates(model, tokens); return Math.ceil(tokens * r[3] + maxOut * r[1]); };

// errors in Claude's own shape, so the app's existing code understands them, plus our code for a translated message
const TYPES = { 400: 'invalid_request_error', 401: 'authentication_error', 403: 'permission_error', 413: 'request_too_large', 429: 'rate_limit_error' };
export const aiError = (status, code, message, wait) => new Response(JSON.stringify({ type: 'error', error: { type: TYPES[status] || 'api_error', message: message || code, code } }),
  { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(wait ? { 'retry-after': String(wait) } : {}) } });

export const models = () => new Response(JSON.stringify({ data: Object.keys(PRICES).map(id => ({ type: 'model', id })), has_more: false }), { headers: { 'content-type': 'application/json' } });

// ---------- what goes on to Claude: text and photos, in the shapes the app uses. No tools, files, links or paid extras ----------
function clean(body, size) {
  const no = () => new ApiError(400, 'bad_request'); let photos = 0, photoSize = 0;
  const block = b => {
    if (!b || typeof b !== 'object') throw no();
    if (b.type === 'text' && typeof b.text === 'string') return { type: 'text', text: b.text, ...(b.cache_control ? { cache_control: { type: 'ephemeral' } } : {}) };
    const s = b.type === 'image' && b.source;
    if (!s || s.type !== 'base64' || !PHOTO.includes(s.media_type) || typeof s.data !== 'string') throw no();
    photos++; photoSize += s.data.length; return { type: 'image', source: { type: 'base64', media_type: s.media_type, data: s.data } };
  };
  const content = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(block) : (() => { throw no(); })();
  if (!Array.isArray(body.messages) || !Number.isInteger(body.max_tokens) || body.max_tokens < 1) throw no();
  const messages = body.messages.map(m => { if (!m || (m.role !== 'user' && m.role !== 'assistant')) throw no(); return { role: m.role, content: content(m.content) }; });
  const system = body.system ? content(body.system) : null, text = size - photoSize, effort = body.output_config && body.output_config.effort;
  if (photos > MAX_PHOTOS || text > MAX_TEXT) throw new ApiError(413, 'too_large');
  return { text, photos, out: { max_tokens: Math.min(body.max_tokens, MAX_OUT), messages, stream: body.stream === true, ...(system ? { system } : {}), ...(EFFORT.includes(effort) ? { output_config: { effort } } : {}) } };
}

// ---------- limits ----------
// ?1 month, ?2 person, ?3 day, ?4 what began before this is lost
const HELD = 'coalesce(sum(CASE WHEN at > ?4 THEN micros ELSE coalesce(seen, micros) END), 0)';
// used: today's questions
const spentBy = who => `SELECT coalesce((SELECT micros FROM ai_month WHERE month = ?1 AND user_id = ${who}), 0) AS mine, coalesce((SELECT micros FROM ai_month WHERE month = ?1 AND user_id = ''), 0) AS everybody,
  (SELECT coalesce(sum(micros), 0) FROM ai_days WHERE day = ?3) AS today, (SELECT count(*) FROM ai_holds WHERE user_id = ${who} AND at > ?4) AS running,
  (SELECT ai_used FROM users WHERE id = ${who} AND ai_used_day = ?3) AS used, (SELECT ${HELD} FROM ai_holds WHERE month = ?1 AND user_id = ${who}) AS mine_held, (SELECT ${HELD} FROM ai_holds WHERE month = ?1) AS everybody_held, (SELECT ${HELD} FROM ai_holds WHERE day = ?3) AS today_held`, SPENT = spentBy('?2');
export const aiAlso = (db, session) => db.prepare(spentBy(whoIs(2))).bind(monthOf(), session, dayNo(), Date.now() - LOST);
const fits = (k, limit) => `(n.${k} < ${limit} AND n.${k} + n.${k}_held + ?5 <= ${limit} + ${SLACK})`;
const SET_ASIDE = `WITH n AS (${SPENT}) INSERT INTO ai_holds (id, user_id, month, day, model, job, micros, at)
  SELECT ?6, ?2, ?1, ?3, ?7, ?8, ?5, ?9 FROM n WHERE n.running < ${AT_ONCE} AND ${fits('mine', '?10')} AND ${fits('everybody', '?11')} AND (?12 = 0 OR ${fits('today', '?12')}) AND coalesce(n.used, 0) < ?13 RETURNING id`;
// ...and one of today's questions, only together with it
const TAKE_ONE = `UPDATE users SET ai_used = CASE WHEN ai_used_day = ?1 THEN ai_used ELSE 0 END + 1, ai_used_day = ?1 WHERE id = ?2 AND EXISTS (SELECT 1 FROM ai_holds WHERE id = ?3) RETURNING ai_used`;

/** Claude's own counter (free): how many tokens this question really has. null = it did not answer */
async function realSize(env, w, model) {
  const words = [w.out.system, ...w.out.messages.map(m => m.content)].flatMap(c => typeof c === 'string' ? c : (c || []).map(b => b.text || '')).join('\n'); if (!words.trim()) return null;
  try {
    const r = await fetch(API + '/count_tokens', { method: 'POST', headers: headers(env), body: JSON.stringify({ model, messages: [{ role: 'user', content: words }] }), signal: AbortSignal.timeout(3000) });
    const n = +(await r.json()).input_tokens;   // always read to the end: an answer left open holds up the next request
    return n > 0 ? sizeOf(Math.ceil(n * 1.02), w.photos, w.out.messages.length) : null;
  } catch { return null; }
}
/** sets the most this question can cost aside and takes one of today's questions, in one step: many requests at the same moment cannot pass a limit together.
 * → null, or [status, code, message, seconds to wait] */
async function setAside(env, w) {
  const db = env.DB, { set, lim } = w, now = Date.now(), at = [w.month, w.user.id, w.day, now - LOST], spent = () => db.prepare(SPENT).bind(...at).first();
  let x = w.user.also[0], size = sizeOf(w.text, w.photos, w.out.messages.length); const safe = size, saving = !set.smart || (set.saverAt && x.everybody >= set.aiTotal * set.saverAt / 100);
  const over = (k, limit, most) => x[k] >= limit || x[k] + x[k + '_held'] + most > limit + SLACK;
  const why = tokens => { const most = mostOf(FAST, tokens, w.maxOut);
    return x.running >= AT_ONCE ? [429, 'ai_busy', 'Too many questions at the same time', 5]
      : over('everybody', set.aiTotal, most) ? [429, 'ai_total_limit', "This month's AI budget is used up", nextUtcDay()]
      : set.aiDayTotal && over('today', set.aiDayTotal, most) ? [429, 'ai_total_day', "Today's AI budget is used up", nextUtcDay()]
      : over('mine', lim.month, most) ? [429, 'ai_month_limit', 'Your AI limit for this month is reached', nextUtcDay()]
      : (x.used || 0) >= lim.day ? [429, 'ai_day_limit', 'Your AI limit for today is reached', nextUtcDay()] : null; };
  const hold = async (model, tokens) => { const id = crypto.randomUUID();
    const [, took] = await db.batch([db.prepare(SET_ASIDE).bind(...at, mostOf(model, tokens, w.maxOut), id, model, w.job, now, lim.month, set.aiTotal, set.aiDayTotal, lim.day), db.prepare(TAKE_ONE).bind(w.day, w.user.id, id)]);
    if (!took.results.length) return false;
    w.model = model; w.hold = id; w.used = took.results[0].ai_used; return true; };
  const hopeless = why(leastOf(w.text));
  if (!hopeless) for (const model of new Set([saving ? FAST : w.model, FAST])) {   // too dear for what is left: the fast model answers instead
    if (await hold(model, safe)) return null;
    const real = await realSize(env, w, model); if (!real || real >= safe) continue;   // the safe guess is several times too high for words: near a limit Claude counts them
    size = real; if (await hold(model, real)) return null;
  }
  w.model = FAST; if (hopeless) return hopeless;
  x = await spent(); return why(size) || [429, 'ai_busy', 'Too many questions at the same time', 5];
}

// ---------- counting ----------
const ADD = ['requests', 'failed', 'refused', 'tok_in', 'tok_out', 'micros', 'ms'], qs = ADD.map(() => '?').join(', '), sum = 'ON CONFLICT DO UPDATE SET ' + ADD.map(k => `${k} = ${k} + excluded.${k}`).join(', ');
const HERE = 'EXISTS (SELECT 1 FROM users WHERE id = ?)';   // a deleted person's own rows are not made again; the totals of everybody always count
const OPEN = "(? = '' OR EXISTS (SELECT 1 FROM ai_holds WHERE id = ?))";   // a question counts once: whoever comes second finds its hold gone. '' = it never had one
const daily = (env, w, v, hold = '') => [
  env.DB.prepare(`INSERT INTO ai_days (day, model, job, ${ADD.join(', ')}) SELECT ?, ?, ?, ${qs} WHERE ${OPEN} ${sum}`).bind(w.day, w.model, w.job, ...v, hold, hold),
  env.DB.prepare(`INSERT INTO ai_usage (user_id, day, model, job, ${ADD.join(', ')}) SELECT ?, ?, ?, ?, ${qs} WHERE ${HERE} AND ${OPEN} ${sum}`).bind(w.user.id, w.day, w.model, w.job, ...v, w.user.id, hold, hold),
];
const monthly = 'ON CONFLICT DO UPDATE SET requests = requests + 1, micros = micros + excluded.micros RETURNING micros';
// a question is over: its real cost in the totals, its hold gone, all in one step
const count = (env, w, c, failed, ms) => env.DB.batch([
  env.DB.prepare(`INSERT INTO ai_month (month, user_id, requests, micros) SELECT ?, '', 1, ? WHERE ${OPEN} ${monthly}`).bind(w.month, c.micros, w.hold, w.hold),
  env.DB.prepare(`INSERT INTO ai_month (month, user_id, requests, micros) SELECT ?, ?, 1, ? WHERE ${HERE} AND ${OPEN} ${monthly}`).bind(w.month, w.user.id, c.micros, w.user.id, w.hold, w.hold),
  ...daily(env, w, [1, failed ? 1 : 0, 0, c.in, c.out, c.micros, ms], w.hold),
  env.DB.prepare('DELETE FROM ai_holds WHERE id = ?').bind(w.hold),
]);

const usd = m => '$' + (m / 1e6).toFixed(2);
const giveBack = (env, w) => env.DB.prepare('UPDATE users SET ai_used = max(ai_used - 1, 0) WHERE id = ? AND ai_used_day = ?').bind(w.user.id, w.day).run();
// w = { user, set, lim, model, job, month, day, hold, start }; free: the person got nothing and it is not their fault, so today's question comes back
async function record(env, w, usage, failed, free) {
  const c = costOf(w.model, usage || {});
  try {
    const r = await count(env, w, c, failed, Date.now() - w.start);
    if (free) await giveBack(env, w);
    if (!r[0].results.length) return;   // it took so long that it was already counted as lost
    // said once, by the request that crosses the line
    const all = r[0].results[0].micros, mine = r[1].results.length ? r[1].results[0].micros : 0, crossed = (now, line) => now >= line && now - c.micros < line;
    if (crossed(mine, w.lim.month)) await note(env, 'person', `Reached the AI limit of this month (${usd(w.lim.month)})`, w.user.id);
    const p = [100, 80, 50].find(x => crossed(all, w.set.aiTotal * x / 100));
    if (p) await note(env, 'ai', `${p}% of this month's AI budget is used (${usd(all)} of ${usd(w.set.aiTotal)})`);
    if (p === 80) await tell(env, 'near');
  } catch (e) { console.error('usage', e && e.message); await note(env, 'error', 'AI use could not be counted yet: ' + (e && e.message)); }   // its hold stays, so it still counts (countLost)
}
/** questions that never came to an end (the phone left and Cloudflare stopped waiting) are counted with what they had cost, or the most they could */
export async function countLost(env) {
  const { results } = await env.DB.prepare('SELECT * FROM ai_holds WHERE at < ? LIMIT 100').bind(Date.now() - LOST).all();
  for (const h of results) await count(env, { ...h, user: { id: h.user_id }, hold: h.id }, { in: 0, out: 0, micros: h.seen ?? h.micros }, true, 0);
  return results.length;
}

// The usage numbers inside a streamed answer (message_start has the input, message_delta the final output).
// During a long answer its cost so far is noted every 10 seconds: when the phone leaves, Cloudflare stops this reader half a minute later.
// The real number comes only at the very end; an answer that breaks before that counts with what was written until then (thinking is not shown, so time counts too).
async function usageOfStream(env, w, body) {
  const rd = body.getReader(), dec = new TextDecoder(); let buf = '', usage = null, failed = false, whole = false, letters = 0, noted = Date.now();
  const soFar = () => ({ ...usage, output_tokens: Math.ceil(Math.min(w.maxOut, Math.max(letters / 2.5, (Date.now() - w.start) / 1000 * 150))) });
  const line = l => {
    if (!l.startsWith('data:')) return;
    if (!/"(usage|error)"/.test(l)) { letters += l.length; return; }
    let d; try { d = JSON.parse(l.slice(5)); } catch { return; }
    if (d.type === 'message_start' && d.message) usage = { ...d.message.usage };
    else if (d.type === 'message_delta' && d.usage) { usage = { ...usage, ...d.usage }; whole = true; }
    else if (d.type === 'error') failed = true;
  };
  try {
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); const parts = buf.split('\n'); buf = parts.pop(); parts.forEach(line);
      if (usage && Date.now() - noted > 10e3) { noted = Date.now();
        await env.DB.prepare('UPDATE ai_holds SET seen = ? WHERE id = ?').bind(costOf(w.model, soFar()).micros, w.hold).run().catch(() => {}); }
    }
    line(buf);
  } catch { failed = true; }
  if (usage && !whole) { usage = soFar(); failed = true; }
  return { usage, failed };
}

// Claude's answer in plain words, for the Activity list. Its number stays, for looking it up.
const noCredit = (status, e) => status === 402 || (status === 400 && /credit|billing/i.test((e && e.message) || ''));
const whatWentWrong = (status, e) => `${noCredit(status, e) ? 'The Claude credit is used up' : status === 401 || status === 403 ? 'Claude does not accept the shared key' : status === 429 ? 'Claude says we ask too fast'
  : status === 413 ? 'The question was too long for Claude' : status === 400 ? 'Claude could not read the question' : status >= 500 ? 'Claude was too busy to answer' : 'Claude did not answer'} (${status})`;

const nextUtcDay = () => Math.ceil(((dayNo() + 1) * 864e5 - Date.now()) / 1000);

export async function messages(req, user, env, ctx) {
  if (!env.ANTHROPIC_API_KEY) return aiError(503, 'ai_off', 'The AI is not set up on the server yet');
  const { body, size } = await readJson(req, MAX_BODY), db = env.DB;
  if (!Object.hasOwn(PRICES, body.model)) return aiError(400, 'bad_model', 'This model is not available here');
  const { out, text, photos } = clean(body, size), set = user.set;
  const w = { user, set, lim: limitsOf(user, set), model: body.model, job: jobOf(req.headers.get('x-job')), month: monthOf(), day: dayNo(), start: Date.now(), out, text, photos, maxOut: out.max_tokens };
  const stop = (status, code, message, wait) => { ctx.waitUntil(seldom(env, user.id).then(yes => yes && db.batch(daily(env, w, [0, 0, 1, 0, 0, 0, 0]))).catch(e => console.error('usage', e && e.message))); return aiError(status, code, message, wait); };
  if (!aiIsOn(set)) return stop(403, 'ai_paused', 'The AI is switched off for now');
  if (!w.lim.on) return stop(403, user.waiting ? 'ai_waiting' : 'ai_not_allowed', user.waiting ? 'The AI waits for an OK for this account' : 'The AI is switched off for this account');
  if (user.agreed_to !== CONSENT) return stop(403, 'ai_consent', 'This person has not agreed to the shared AI');
  const why = await setAside(env, w), full = why && { ai_total_limit: 'month', ai_total_day: 'day' }[why[1]];
  if (full) ctx.waitUntil(tell(env, full));
  if (why) return stop(...why);
  if (w.used === w.lim.day) ctx.waitUntil(note(env, 'person', `Used all ${w.lim.day} AI requests of today`, user.id));
  const reply = answer(env, w, { ...out, model: w.model }, ctx);
  ctx.waitUntil(reply.catch(() => {}));   // goes on for a while when the phone hangs up, so the cost is known
  return reply;
}

async function answer(env, w, out, ctx) {
  const later = p => ctx.waitUntil(p); let r;
  try {
    r = await fetch(API, { method: 'POST', headers: headers(env), body: JSON.stringify(out) });
  } catch { later(Promise.all([record(env, w, null, true, true), note(env, 'ai', 'Claude could not be reached', w.user.id)])); return aiError(502, 'ai_down', 'The AI could not be reached'); }
  if (!r.ok) {
    let e = null; try { e = (await r.json()).error; } catch {}
    // a problem with OUR key or credit is not the user's: they must not be told that their key is wrong
    const ours = r.status === 401 || r.status === 403 || noCredit(r.status, e);
    later(Promise.all([record(env, w, null, true, ours || r.status === 429 || r.status >= 500), note(env, 'ai', whatWentWrong(r.status, e), w.user.id), ours && tell(env, 'key')]));
    if (ours) return aiError(503, 'ai_key', 'The AI is not available right now');
    return aiError(r.status, 'ai_error', (e && e.message) || 'HTTP ' + r.status, +r.headers.get('retry-after') || 0);
  }
  if (out.stream) {
    // one copy goes to the phone, the other is read here to the end, so it is counted even when the phone hangs up
    const [toApp, toCount] = r.body.tee();
    later(usageOfStream(env, w, toCount).then(x => record(env, w, x.usage, x.failed, x.failed)));
    return new Response(toApp, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
  }
  let text, usage = null;
  try { text = await r.text(); } catch { later(giveBack(env, w)); return aiError(502, 'ai_down', 'The AI could not be reached'); }   // it may have cost something: its hold stays and is counted (countLost)
  try { usage = JSON.parse(text).usage; } catch {}
  later(record(env, w, usage, !usage, !usage));
  return new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
