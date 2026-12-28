// Everybody's AI: the server holds the one Claude key; the app calls the server with its sign-in token instead.
// It speaks the language the app's Claude connection already speaks (js/platform/ai-provider.js: settings.aiBase.anthropic = <server>/ai).
// Every request is counted per person and checked against their limits first. No question, answer or photo is ever stored or logged.
import { ApiError, readJson } from './http.js';
import { dayNo, getSettings, limitsOf, monthOf, note } from './settings.js';

// dollars per million tokens = micros per token: [input, output, reused from cache, stored in cache]. Checked 28 Dec 2026.
// Only these models can be used. A new one needs its price here first.
const PRICES = {
  'claude-haiku-5-5': { small: [0.1, 0.5, 0.01, 0.125], big: [0.5, 2.5, 0.05, 0.625], bigOver: 100000 },   // a prompt over 100,000 tokens costs more
  'claude-sonnet-5-5': { small: [2, 10, 0.1, 2.5] },
  'claude-sonnet-5-6': { small: [2, 10, 0.1, 2.5] },
};
const API = 'https://api.anthropic.com/v1/messages', MAX_BODY = 4 * 1024 * 1024, MAX_OUT = 12000, EFFORT = ['low', 'medium', 'high'];

export function costOf(model, u) {
  const n = k => +u[k] || 0, inp = n('input_tokens'), read = n('cache_read_input_tokens'), wrote = n('cache_creation_input_tokens'), out = n('output_tokens');
  const p = PRICES[model], r = p.big && inp + read + wrote > p.bigOver ? p.big : p.small;
  return { in: inp + read + wrote, out, micros: Math.ceil(inp * r[0] + out * r[1] + read * r[2] + wrote * r[3]) };
}

// errors in Claude's own shape, so the app's existing code understands them, plus our code for a translated message
const TYPES = { 400: 'invalid_request_error', 401: 'authentication_error', 403: 'permission_error', 413: 'request_too_large', 429: 'rate_limit_error' };
export const aiError = (status, code, message, wait) => new Response(JSON.stringify({ type: 'error', error: { type: TYPES[status] || 'api_error', message: message || code, code } }),
  { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(wait ? { 'retry-after': String(wait) } : {}) } });

export const models = () => new Response(JSON.stringify({ data: Object.keys(PRICES).map(id => ({ type: 'model', id })), has_more: false }), { headers: { 'content-type': 'application/json' } });

async function record(env, userId, model, usage, failed) {
  const c = costOf(model, usage || {}), day = dayNo(), month = monthOf();
  const total = id => env.DB.prepare('INSERT INTO ai_month (month, user_id, requests, micros) VALUES (?, ?, 1, ?) ON CONFLICT DO UPDATE SET requests = requests + 1, micros = micros + excluded.micros').bind(month, id, c.micros);
  try {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO ai_usage (user_id, day, model, requests, failed, tok_in, tok_out, micros) VALUES (?, ?, ?, 1, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET requests = requests + 1, failed = failed + excluded.failed, tok_in = tok_in + excluded.tok_in, tok_out = tok_out + excluded.tok_out, micros = micros + excluded.micros`)
        .bind(userId, day, model, failed ? 1 : 0, c.in, c.out, c.micros),
      total(userId), total(''),
    ]);
  } catch (e) { console.error('usage', e && e.message); await note(env, 'error', 'AI use could not be counted: ' + (e && e.message)); }
}

// the usage numbers inside a streamed answer (message_start has the input, message_delta the final output)
async function usageOfStream(body) {
  const rd = body.getReader(), dec = new TextDecoder(); let buf = '', usage = null, failed = false;
  const line = l => {
    if (!l.startsWith('data:') || !/"(usage|error)"/.test(l)) return;
    let d; try { d = JSON.parse(l.slice(5)); } catch { return; }
    if (d.type === 'message_start' && d.message) usage = { ...d.message.usage };
    else if (d.type === 'message_delta' && d.usage) usage = { ...usage, ...d.usage };
    else if (d.type === 'error') failed = true;
  };
  try {
    for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const parts = buf.split('\n'); buf = parts.pop(); parts.forEach(line); }
    line(buf);
  } catch { failed = true; }
  return { usage, failed };
}

const nextUtcDay = () => Math.ceil(((dayNo() + 1) * 864e5 - Date.now()) / 1000);

export async function messages(req, user, env, ctx) {
  if (!env.ANTHROPIC_API_KEY) return aiError(503, 'ai_off', 'The AI is not set up on the server yet');
  const { body } = await readJson(req, MAX_BODY), db = env.DB;
  if (!Object.hasOwn(PRICES, body.model)) return aiError(400, 'bad_model', 'This model is not available here');
  if (!Array.isArray(body.messages) || !Number.isInteger(body.max_tokens) || body.max_tokens < 1) return aiError(400, 'bad_request');

  const set = await getSettings(db), lim = limitsOf(user, set);
  if (!set.aiOn) return aiError(403, 'ai_paused', 'The AI is switched off for now');
  if (!lim.on) return aiError(403, 'ai_not_allowed', 'The AI is switched off for this account');
  const spent = Object.fromEntries((await db.prepare("SELECT user_id, micros FROM ai_month WHERE month = ? AND user_id IN (?, '')").bind(monthOf(), user.id).all()).results.map(r => [r.user_id, r.micros]));
  if ((spent[''] || 0) >= set.aiTotal) return aiError(429, 'ai_total_limit', "This month's AI budget is used up", nextUtcDay());
  if ((spent[user.id] || 0) >= lim.month) return aiError(429, 'ai_month_limit', 'Your AI limit for this month is reached', nextUtcDay());
  // taken in one step, so many requests at the same moment cannot pass the limit together
  const today = dayNo();
  const slot = await db.prepare(`UPDATE users SET ai_used = CASE WHEN ai_used_day = ?1 THEN ai_used ELSE 0 END + 1, ai_used_day = ?1
    WHERE id = ?2 AND CASE WHEN ai_used_day = ?1 THEN ai_used ELSE 0 END < ?3 RETURNING ai_used`).bind(today, user.id, lim.day).first();
  if (!slot) return aiError(429, 'ai_day_limit', 'Your AI limit for today is reached', nextUtcDay());

  // only what the app needs goes on: no tools, no paid extras, no endless answers
  const effort = body.output_config && body.output_config.effort;
  const out = { model: body.model, max_tokens: Math.min(body.max_tokens, MAX_OUT), messages: body.messages, stream: body.stream === true,
    ...(body.system ? { system: body.system } : {}), ...(EFFORT.includes(effort) ? { output_config: { effort } } : {}) };
  let r;
  try {
    r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify(out) });
  } catch { ctx.waitUntil(Promise.all([record(env, user.id, body.model, null, true), note(env, 'ai', 'Claude could not be reached', user.id)])); return aiError(502, 'ai_down', 'The AI could not be reached'); }

  if (!r.ok) {
    let e = null; try { e = (await r.json()).error; } catch {}
    ctx.waitUntil(Promise.all([record(env, user.id, body.model, null, true), note(env, 'ai', `Claude answered ${r.status} ${(e && e.type) || ''}`, user.id)]));
    // a problem with OUR key or credit is not the user's: they must not be told that their key is wrong
    if (r.status === 401 || r.status === 402 || r.status === 403 || (r.status === 400 && /credit|billing/i.test((e && e.message) || ''))) return aiError(503, 'ai_key', 'The AI is not available right now');
    return aiError(r.status, 'ai_error', (e && e.message) || 'HTTP ' + r.status, +r.headers.get('retry-after') || 0);
  }
  if (out.stream) {
    // one copy goes to the phone, the other is read here to the end, so it is counted even when the phone hangs up
    const [toApp, toCount] = r.body.tee();
    ctx.waitUntil(usageOfStream(toCount).then(x => record(env, user.id, body.model, x.usage, x.failed)));
    return new Response(toApp, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
  }
  const text = await r.text(); let usage = null; try { usage = JSON.parse(text).usage; } catch {}
  ctx.waitUntil(record(env, user.id, body.model, usage, !usage));
  return new Response(text, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
