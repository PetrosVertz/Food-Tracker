// Server test: the real Worker in Cloudflare's own engine (workerd) with a real D1 database, on this computer. No account, no internet.
// Run:  cd server && npm ci && npm test
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { Miniflare, Response as MfResponse, convertV4MiniflareOptions } from 'miniflare';
import { NAMES, DAY_CHANGES, MAX_STORED, push as rawPush } from '../src/sync.js';
import { costOf, countLost, jobOf } from '../src/ai.js';
import { b64 as b64u, lock, raw } from '../src/alerts.js';
import { APP, addressIn, after, before, doors, report, watch } from '../tools/deploy-check.mjs';
import { typed, written } from '../tools/connect.mjs';
import { COPY } from '../src/accounts.js';
import { DEFAULTS as USUAL, readAll } from '../src/settings.js';
import { verifyIdToken } from '../src/identity.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const ok = (name, good, got) => { if (good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 300))); } };

// ---------- a pretend Google / Apple ----------
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const pair = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']), stranger = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'k1' };
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
async function idToken(sub, claims = {}, { key = pair.privateKey, head = {} } = {}) {
  const s = b64({ alg: 'RS256', kid: 'k1', ...head }) + '.' + b64({ iss: 'https://accounts.google.com', aud: 'web-id', sub, exp: Date.now() / 1000 + 3600, name: 'Γιώργος', ...claims });
  return s + '.' + Buffer.from(await crypto.subtle.sign(RSA, key, Buffer.from(s))).toString('base64url');
}
let keyCalls = 0;
// ---------- a pretend Claude ----------
// size: what its free counter says (0 = it does not answer); cut: the answer breaks in the middle, 'end' or 'error'
const claude = { calls: 0, last: null, wait: 0, cut: null, size: 0, asked: 0, usage: { input_tokens: 1000, cache_read_input_tokens: 2000, cache_creation_input_tokens: 0, output_tokens: 500 }, fail: null };
async function fakeClaude(req) {
  claude.calls++; claude.last = { key: req.headers.get('x-api-key'), auth: req.headers.get('authorization'), body: await req.json() };
  if (claude.wait) await new Promise(r => setTimeout(r, claude.wait));
  if (claude.fail === 'dead') throw new Error('no line');
  if (claude.fail) return MfResponse.json({ type: 'error', error: { type: 'x', message: claude.fail[1] } }, { status: claude.fail[0], headers: { 'retry-after': '7' } });
  if (!claude.last.body.stream) return MfResponse.json({ content: [{ type: 'text', text: 'Γεια' }], stop_reason: 'end_turn', usage: claude.usage });
  const { output_tokens, ...input } = claude.usage, ev = d => `event: ${d.type}\ndata: ${JSON.stringify(d)}\n\n`;
  if (claude.cut) return new MfResponse(ev({ type: 'message_start', message: { usage: { ...input, output_tokens: 1 } } }) + ev({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'x'.repeat(10000) } }) + (claude.cut === 'error' ? ev({ type: 'error', error: { type: 'overloaded_error', message: 'busy' } }) : ''), { headers: { 'content-type': 'text/event-stream' } });
  return new MfResponse(ev({ type: 'message_start', message: { usage: { ...input, output_tokens: 1 } } }) + ev({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'say "usage" ' } }) + ev({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens } }) + ev({ type: 'message_stop' }), { headers: { 'content-type': 'text/event-stream' } });
}
// ---------- pretend Apple and Google that pass messages on to the owner's devices ----------
const post = { got: [], say: 201 };
const src = f => ({ type: 'ESModule', path: path.join(dir, 'src', f) });
const engine = (o = {}) => new Miniflare(convertV4MiniflareOptions({
  modulesRoot: path.join(dir, 'src'), modules: ['index.js', 'http.js', 'accounts.js', 'identity.js', 'sync.js', 'settings.js', 'ai.js', 'control.js', 'tidy.js', 'brakes.js', 'alerts.js', 'social.js'].map(src),
  compatibilityDate: '2026-12-01', d1Databases: ['DB'],
  bindings: { ALLOWED_ORIGINS: 'https://petrosvertz.github.io,capacitor://localhost,https://localhost', GOOGLE_CLIENT_IDS: 'web-id,ios-id', APPLE_CLIENT_IDS: 'app-id', ANTHROPIC_API_KEY: 'sk-real', CONTROL_KEY: 'a-long-control-password' },
  async outboundService(req) {
    if (req.url.startsWith('https://api.anthropic.com/v1/models')) return req.headers.get('x-api-key') === 'sk-real' ? MfResponse.json({ data: [{ id: 'claude-haiku-5-5' }] }) : new MfResponse('no', { status: 401 });
    if (req.url === 'https://api.anthropic.com/v1/messages') return fakeClaude(req);
    if (req.url === 'https://api.anthropic.com/v1/messages/count_tokens') { claude.asked++; await req.text(); if (claude.size === 'silent') await claude.silent; return claude.size ? MfResponse.json({ input_tokens: claude.size }) : new MfResponse('no', { status: 500 }); }
    if (/push\.apple\.com|fcm\.googleapis/.test(req.url)) { post.got.push({ url: req.url, h: Object.fromEntries(req.headers), body: new Uint8Array(await req.arrayBuffer()) }); return new MfResponse(null, { status: req.url.endsWith('/lost') && post.got.length > 1 ? 410 : post.say }); }
    keyCalls++;
    return ['https://www.googleapis.com/oauth2/v3/certs', 'https://appleid.apple.com/auth/keys'].includes(req.url) ? MfResponse.json({ keys: [jwk] }) : new MfResponse('no', { status: 404 });
  }, ...o,
}));
const mf = engine();
const tables = async db => {
  for (const f of fs.readdirSync(path.join(dir, 'migrations')).sort()) {
    const sql = fs.readFileSync(path.join(dir, 'migrations', f), 'utf8').replace(/--.*$/gm, '');
    for (const st of sql.split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(st).run();
  }
};

try {
  const db = await mf.getD1Database('DB');
  await tables(db);
  const call = async (method, url, { token, body, origin, headers } = {}) => {
    const r = await mf.dispatchFetch('https://api.test' + url, { method, headers: { ...(token && { authorization: 'Bearer ' + token }), ...(origin && { origin }), ...headers }, ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
    const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch {}
    return { status: r.status, data, text, headers: r.headers, code: data && data.error && data.error.code };
  };
  const signIn = async (sub, claims, o) => call('POST', '/v1/auth/signin', { body: { provider: 'google', idToken: await idToken(sub, claims, o) } });
  const push = (token, changes, schema = 2) => call('POST', '/v1/sync/push', { token, body: { schema, changes } });
  const pull = (token, since = 0, schema = 2) => call('GET', `/v1/sync/pull?since=${since}&schema=${schema}`, { token });

  // ---------- names match the app ----------
  const ctx = { localStorage: { getItem: () => null, setItem() {}, removeItem() {}, length: 0, key: () => null }, addEventListener() {}, document: {}, console, setTimeout, clearTimeout };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, '../js/platform/store.js'), 'utf8') + '\n;this.names = Store.copy.names();', ctx);
  ok('the server accepts exactly the names the app copies online', [...ctx.names].sort().join() === [...NAMES].sort().join(), { app: [...ctx.names], server: [...NAMES] });

  // ---------- the app's own code (js/platform/server.js + ai-provider.js) talks to this server ----------
  {
    const kept = {}, read = f => fs.readFileSync(path.join(dir, '..', f), 'utf8');
    const app = { SERVER_URL: 'https://api.test', VERSION: '0.9.1', DEFAULT_MODEL: '', settings: { provider: 'gemini' }, S: { srv_ai_day_limit: 1, srv_full: 1, srv_offline: 1, srv_server: 1, srv_signed_out: 1, srv_ai_consent: 1 }, t: k => k, fmtClock: x => x, aiGate() {}, location: { hash: '' }, history: {}, Phone: { platform: () => 'web' },
      Store: { load: (k, fb) => kept[k] ?? fb, save: (k, v) => { kept[k] = JSON.parse(JSON.stringify(v)); return true; } }, fetchT: (url, o) => mf.dispatchFetch(url, { ...o, headers: { ...o.headers, origin: 'https://petrosvertz.github.io' } }),
      crypto, URL, URLSearchParams, AbortController, Blob, TextDecoder, setTimeout, clearTimeout, console };
    vm.createContext(app); vm.runInContext(read('js/platform/server.js') + '\n' + read('js/platform/ai-provider.js') + '\n;this.Server = Server; this.shared = SharedProvider;', app);
    await app.Server.signIn('google', await idToken('app-user', { nonce: 'n1' }), 'n1');
    ok('the app signs in, knows the name and how much AI is left', kept.account.name === 'Γιώργος' && kept.account.me.ai.day === 50 && kept.account.me.ai.on === true && !app.shared.ready(), kept.account);
    const early = await call('POST', '/ai/v1/messages', { headers: { 'x-api-key': kept.account.token }, body: { model: 'claude-haiku-5-5', max_tokens: 10, messages: [{ role: 'user', content: 'x' }] } });
    ok('nobody gets an answer before agreeing', early.status === 403 && early.code === 'ai_consent' && claude.calls === 0, early.data);
    await app.Server.useShared(); ok('the yes is kept on the server, with its time', (await db.prepare('SELECT agreed_at FROM users').first('agreed_at')) > Date.now() - 5000 && (await app.Server.refresh()).ai.agreed === true); const chain = await app.shared.chain({ tier: 'default' }), ask = o => app.shared.generate({ prompt: 'one two', cacheFrom: 4, turns: [{ role: 'user', text: 'a' }, { role: 'coach', text: 'b' }], effort: 'low', task: 'coach-gym', timeoutMs: 5000, ...o }, chain[0]).catch(e => e);
    const one = await ask(); let live = ''; const two = await ask({ onText: x => { live = x; } });
    ok('the app asks the shared AI, whole and streamed', one.text === 'Γεια' && two.text === 'say "usage" ' && live === two.text && two.usage.output === 500, { one, two, m: one.message });
    ok('… counted under the right helper, with the app version', (await db.prepare("SELECT requests FROM ai_usage WHERE job = 'coach-gym'").first('requests')) === 2 && (await db.prepare("SELECT app FROM sessions WHERE app LIKE 'web/0.9.1%'").first('app')) !== null);
    ok('… and every model the app can pick has a price here', (await Promise.all((await app.shared.chain({ tier: 'advanced' })).map(m => app.shared.generate({ prompt: 'x', timeoutMs: 5000 }, m).then(() => true, e => e.message)))).every(x => x === true));
    await db.prepare('UPDATE users SET ai_used = 50 WHERE id = ?').bind(kept.account.id).run(); const no = await ask();
    ok('a limit reaches the person as their own text', no.kind === 'cap' && no.message === 'srv_ai_day_limit' && no.fatal === true, { k: no.kind, m: no.message });
    const file = JSON.parse(await (await app.Server.mine()).text()); ok('Get My Data brings a file with everything', file.account.name === 'Γιώργος' && file.sharedAI.agreed && file.sharedAI.days.length && file.devices[0].app === 'web/0.9.1', file);
    await app.Server.stopShared(); ok('stopping is told to the server too', (await db.prepare('SELECT agreed_at FROM users').first('agreed_at')) === null && !kept.account.aiOk && !kept.account.untold);
    await app.Server.useShared(); await db.prepare('UPDATE users SET agreed_at = NULL, agreed_to = NULL').run(); await db.prepare('UPDATE users SET ai_used = 0').run(); const again = await ask();
    ok('no yes on the server: said, and the phone goes back to its own AI', again.message === 'srv_ai_consent' && !kept.account.aiOk && app.settings.provider === 'gemini', again.message);
    await app.Server.erase(); ok('delete account from the app: gone on both sides', !kept.account.token && app.settings.provider === 'gemini' && (await db.prepare('SELECT count(*) n FROM users').first('n')) === 0);
    await db.batch(['ai_usage', 'ai_days', 'ai_month', 'traffic', 'events', 'active_days', 'gone'].map(x => db.prepare('DELETE FROM ' + x))); keyCalls = 0; claude.calls = 0;   // the parts below count from zero
  }

  // ---------- basics + web view origins ----------
  ok('health', (await call('GET', '/v1/health')).data?.ok === true);
  ok('unknown address = 404', (await call('GET', '/v1/constructor')).status === 404);
  for (const o of ['https://petrosvertz.github.io', 'capacitor://localhost', 'https://localhost']) {
    const r = await call('OPTIONS', '/v1/sync/push', { origin: o });
    ok('allowed from ' + o, r.status === 204 && r.headers.get('access-control-allow-origin') === o && /authorization/.test(r.headers.get('access-control-allow-headers')));
  }
  ok('another website is not allowed', !(await call('OPTIONS', '/v1/sync/push', { origin: 'https://evil.test' })).headers.get('access-control-allow-origin'));
  ok('the app may read how long to wait', (await call('POST', '/ai/v1/messages', { origin: 'https://petrosvertz.github.io', body: {} })).headers.get('access-control-expose-headers') === 'retry-after' && !(await call('GET', '/v1/health', { origin: 'https://evil.test' })).headers.get('access-control-expose-headers'));
  ok('errors can be read by the app too', (await call('GET', '/v1/me', { origin: 'capacitor://localhost' })).headers.get('access-control-allow-origin') === 'capacitor://localhost');

  // ---------- sign-in ----------
  const a1 = await signIn('petros'), a2 = await signIn('petros', { aud: 'ios-id' });
  ok('first sign-in makes an account', a1.status === 200 && a1.data.isNew === true, a1.data);
  ok('second device (other platform) = same account, own token', a2.data?.isNew === false && a2.data.user.id === a1.data.user.id && a2.data.token !== a1.data.token);
  ok('Apple sign-in works', (await call('POST', '/v1/auth/signin', { body: { provider: 'apple', idToken: await idToken('ap', { iss: 'https://appleid.apple.com', aud: 'app-id' }) } })).status === 200);
  const refused = {
    'signed by a stranger': await signIn('petros', {}, { key: stranger.privateKey }), 'made for another app': await signIn('petros', { aud: 'other' }),
    'expired': await signIn('petros', { exp: Date.now() / 1000 - 3600 }), 'without expiry': await signIn('petros', { exp: undefined }), 'wrong issuer': await signIn('petros', { iss: 'https://evil.test' }),
    'alg none': await signIn('petros', {}, { head: { alg: 'none' } }), 'unknown key': await signIn('petros', {}, { head: { kid: 'zz' } }),
    'not a token': await call('POST', '/v1/auth/signin', { body: { provider: 'google', idToken: 'a.b.c' } }),
  };
  for (const [k, r] of Object.entries(refused)) ok('refused: ' + k, r.status === 401 && r.code === 'bad_token', r);
  { const net = globalThis.fetch, clock = Date.now; let up = true, late = 0; globalThis.fetch = async () => { if (!up) throw new Error('no connection'); return Response.json({ keys: [jwk] }); }; Date.now = () => clock() + late;
    const at = async (hours, on, kid = 'k1') => { late = hours * 36e5; up = on; return verifyIdToken({ GOOGLE_CLIENT_IDS: 'web-id' }, 'google', await idToken('ann', {}, { head: { kid } })).then(r => r.subject, e => e.code); };
    const got = [await at(0, false), await at(0, true), await at(3, false), await at(3, false, 'k2'), await at(25, false), await at(25, true)]; globalThis.fetch = net; Date.now = clock;
    ok('Google cannot be reached for a moment: sign-in goes on with the key of earlier today, not with an unknown or an old one', got.join() === 'provider_down,ann,ann,provider_down,provider_down,ann', got); }
  ok('refused: unknown provider', (await call('POST', '/v1/auth/signin', { body: { provider: 'toString', idToken: 'x' } })).code === 'provider_off');
  ok('Google keys are remembered, not fetched each time', keyCalls <= 2, keyCalls);
  const stored = JSON.stringify([(await db.prepare('SELECT * FROM users').all()).results, (await db.prepare('SELECT * FROM identities').all()).results, (await db.prepare('SELECT * FROM sessions').all()).results]);
  ok('the name is kept for the control room, the token is not', stored.includes('Γιώργος') && !stored.includes(a1.data.token));
  const A = a1.data.token, A2 = a2.data.token, friendIn = await signIn('friend'); let B = friendIn.data.token;
  ok('no token = signed out', (await pull(undefined)).code === 'signed_out' && (await pull('0'.repeat(64))).code === 'signed_out');

  // ---------- sync ----------
  const owner = 'a-long-control-password', settings = v => call('PATCH', '/control/api/settings', { token: owner, body: v });
  const bit = [{ name: 'foods', key: 'x', at: 1, value: 1 }], copy = (token, yes, o) => call('POST', '/v1/me/copy', { token, body: { yes, adult: true, text: COPY, ...o } }), has = async token => (await call('GET', '/v1/me', { token })).data.copy;
  ok('no online copy without a yes to it, whatever they said to the AI', (await push(A, bit)).code === 'sync_consent' && (await pull(A)).code === 'sync_consent' && (await has(A)).since === null && (await has(A)).open === true);
  ok('the yes needs 16 or older, and the text in force', (await copy(A, true, { adult: undefined })).code === 'bad_value' && (await copy(A, true, { text: COPY + 1 })).code === 'update_app' && (await copy(A, 'yes')).code === 'bad_value' && (await copy(A, false)).data.since === null);
  await settings({ syncOn: false }); ok('the owner shut it: no new yes, no copying, and the app is told before anybody signs in', (await copy(A, true)).code === 'sync_off' && (await push(A, bit)).code === 'sync_off' && (await pull(A)).code === 'sync_off' && (await call('GET', '/v1/config')).data.copy === false); await settings({ syncOn: true });
  { const y = await copy(A, true), again = await copy(A2, true); ok('a yes, and the other phone of the same person has the same one', y.data.since > Date.now() - 5000 && again.data.since === y.data.since && (await has(A2)).since === y.data.since && (await call('GET', '/v1/config')).data.copy === true, [y.data, again.data]); await copy(B, true); }
  const T = Date.now() - 1e6;
  const values = { obj: { n: 'Φέτα "150 g"', x: [1, null, 0.1], __q: { d: '\u2028😀' } }, num: 80.5, str: '80', yes: true, nul: null, arr: [] };
  const p1 = await push(A, Object.entries(values).map(([k, value]) => ({ name: 'weights', key: k, at: T, value })));
  ok('push', p1.status === 200 && p1.data.seq === 6, p1.data);
  let got = await pull(A2);
  ok('the other device gets every kind of value unchanged', got.data?.changes.length === 6 && got.data.changes.every(c => JSON.stringify(c.value) === JSON.stringify(values[c.key]) && c.at === T), got.text);
  ok('nothing new after that', (await pull(A2, got.data.next)).data.changes.length === 0);
  ok('another person sees nothing', (await pull(B)).data.changes.length === 0);
  await push(B, [{ name: 'weights', key: 'num', at: T + 9e5, value: 1 }]);
  ok('another person cannot change it', (await pull(A)).data.changes.find(c => c.key === 'num').value === 80.5);

  const s0 = got.data.next, id = '2026-12-28/abc';
  await push(A, [{ name: 'dayLog', key: id, at: T + 20, value: 'new' }]);
  await push(A2, [{ name: 'dayLog', key: id, at: T + 10, value: 'old' }]);
  ok('the newer change wins, whoever arrives last', (await pull(A, s0)).data.changes.map(c => c.value).join() === 'new');
  const s1 = (await pull(A, s0)).data.next;
  await push(A, [{ name: 'dayLog', key: id, at: T + 20, value: 'new' }]);
  ok('the same push twice changes nothing', (await pull(A, s1)).data.changes.length === 0);
  await push(A, [{ name: 'dayLog', key: id, at: T + 30, deleted: true }]);
  await push(A2, [{ name: 'dayLog', key: id, at: T + 25, value: 'zombie' }]);
  got = await pull(A2, s1);
  ok('a delete travels and an older edit cannot bring it back', got.data.changes.length === 1 && got.data.changes[0].deleted === true && !('value' in got.data.changes[0]), got.data);
  await push(A, [{ name: 'dayLog', key: 'twice', at: T, value: 1 }, { name: 'dayLog', key: 'twice', at: T + 1, value: 2 }]);
  ok('one record twice in a push: the newer stays', (await pull(A, got.data.next)).data.changes.map(c => c.value).join() === '2');
  await push(A, [{ name: 'targets', key: '_', at: Date.now() + 9e9, value: 'future' }]);
  await new Promise(r => setTimeout(r, 5));
  await push(A2, [{ name: 'targets', key: '_', at: Date.now(), value: 'now' }]);
  ok('a phone with a future clock does not win forever', (await pull(A)).data.changes.find(c => c.name === 'targets').value === 'now');

  // ---------- refused pushes save nothing ----------
  const before = (await has(A)).seq, good = { name: 'foods', key: 'g', at: T, value: 1 };
  for (const [k, c] of Object.entries({ 'phone-only data (settings)': { name: 'settings', key: '_', at: T, value: 1 }, 'no key': { ...good, key: '' }, 'no time': { ...good, at: undefined }, 'value and delete': { ...good, deleted: true }, 'neither': { name: 'foods', key: 'x', at: T }, 'not a record': null }))
    ok('refused: ' + k, (await push(A, [good, c])).code === 'bad_change');
  ok('refused: too many at once', (await push(A, Array(501).fill(good))).code === 'bad_changes');
  ok('refused: too big', (await push(A, [{ ...good, value: 'x'.repeat(600000) }])).status === 413);
  ok('refused: not JSON', (await call('POST', '/v1/sync/push', { token: A, body: '{' })).code === 'bad_json');
  ok('a refused push saved nothing', (await has(A)).seq === before);

  // ---------- old app versions ----------
  ok('a newer app moves the account on', (await push(A, [good], 3)).status === 200);
  const old = [await push(A2, [good], 2), await pull(A2, 0, 2)];
  ok('an older app is told to update, both ways', old.every(r => r.status === 409 && r.code === 'update_app' && r.data.error.schema === 3), old.map(r => r.data));

  // ---------- pages ----------
  for (let i = 0; i < 3; i++) await push(B, Array.from({ length: 400 }, (_, j) => ({ name: 'foods', key: `f${i}-${j}`, at: T, value: { j } })));
  for (let i = 0; i < 6; i++) await push(B, [{ name: 'tpls', key: 'big' + i, at: T, value: 'ω'.repeat(230000) }]);
  const seen = new Set(); let since = 0, pages = 0, largest = 0, r;
  do { r = await pull(B, since); r.data.changes.forEach(c => seen.add(c.name + c.key)); since = r.data.next; pages++; largest = Math.max(largest, r.text.length); } while (r.data.more && pages < 30);
  ok('1,207 records arrive over several pages, none lost', seen.size === 1207 && pages > 3 && pages < 10 && largest < 1.4e6, { n: seen.size, pages, largest });

  // ---------- room ----------
  const kept = () => db.prepare("SELECT coalesce(sum(length(CAST(value AS BLOB))), 0) AS n FROM records WHERE user_id = (SELECT user_id FROM identities WHERE subject = 'friend')").first('n');
  for (let i = 0; i < 6; i++) await push(B, [{ name: 'tpls', key: 'same', at: T + i, value: 'ω'.repeat(230000) }]);   // the same record six times is one record
  let last = null, more = 0; for (; more < 30; more++) { last = await push(B, [{ name: 'tpls', key: 'fill' + more, at: T, value: 'ω'.repeat(230000) }]); if (last.status !== 200) break; }
  ok('one account cannot fill the database', last.code === 'store_full' && last.status === 413 && more > 7 && await kept() <= MAX_STORED && await kept() > MAX_STORED - 6e5, { more, code: last.code, n: await kept() });
  await db.prepare("DELETE FROM records WHERE key LIKE 'fill%' OR key = 'same'").run(); ok('… and has room again when something goes', (await push(B, [good])).status === 200);

  // ---------- taking the yes back, and what a push costs ----------
  { const C = (await signIn('changes her mind')).data.token, rec = (k, value = { n: k }) => ({ name: 'foods', key: k, at: T, value }), id = (await call('GET', '/v1/me', { token: C })).data.user.id, left = () => db.prepare('SELECT count(*) AS n FROM records WHERE user_id = ?').bind(id).first('n');
    const y = (await copy(C, true)).data.since; await push(C, ['a', 'b', 'c'].map(k => rec(k))); const row = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
    const file = async () => (await call('GET', '/v1/me/records?since=0', { token: C })).data.changes.map(c => c.key).join('');
    await settings({ syncOn: false }); ok('Get My Data gives the records too, also while the copy is shut', await file() === 'abc'); await settings({ syncOn: true });
    await call('PATCH', '/control/api/users/' + id, { token: owner, body: { blocked: true } }); ok('a blocked person gets their records, can add none, and can take the yes back, not give it', await file() === 'abc' && (await push(C, bit)).code === 'blocked' && (await copy(C, true)).code === 'blocked' && (await copy(C, false)).data.since === null && await left() === 0);
    await call('PATCH', '/control/api/users/' + id, { token: owner, body: { blocked: false } }); ok('taken back: the copy is gone at once, and nothing goes in any more', (await push(C, bit)).code === 'sync_consent' && await file() === '');
    const late = (n = 1) => rawPush(new Request('https://x', { method: 'POST', body: JSON.stringify({ schema: 2, changes: Array.from({ length: n }, (_, i) => rec('late' + i)) }) }), { ...row, set: USUAL, also: [] }, { DB: db }).then(() => 'in', e => e.code); ok('a push that was already on its way when the yes was taken back leaves nothing behind', await late() === 'sync_consent' && await left() === 0, { n: await left() });
    await copy(C, true); ok('… and when there is a new yes meanwhile, the phone hears that, not a no', await late() === 'copy_new' && await left() === 0);
    await db.prepare('UPDATE users SET copy_at = ?, day = ?, day_changes = ? WHERE id = ?').bind(row.copy_at, Math.floor(Date.now() / 864e5), DAY_CHANGES - 25, id).run(); const many = await Promise.all([late(10), late(10), late(10), late(10)]);
    ok('… many pushes in the same moment cannot pass the day\'s limit together', many.filter(x => x === 'in').length === 2 && many.filter(x => x === 'slow_down').length === 2 && await db.prepare('SELECT day_changes FROM users WHERE id = ?').bind(id).first('day_changes') === DAY_CHANGES - 5, many); await db.prepare('UPDATE users SET day_changes = 0 WHERE id = ?').bind(id).run(); await copy(C, false);
    let tries = 0; const shaky = words => ({ prepare: q => db.prepare(q), batch: l => tries++ ? db.batch(l) : Promise.reject(new Error(words)) }), read = w => { tries = 0; return readAll(shaky(w), [db.prepare('SELECT 1 AS one')]).then(r => r[1][0].one, e => e.message); };
    ok('a hiccup of the database: reading is done once more, and any other problem is not hidden', await read('D1_ERROR: Network connection lost.') === 1 && tries === 2 && await read('D1_ERROR: no such table') === 'D1_ERROR: no such table' && tries === 1);
    ok('a new yes has a new time, so a phone starts afresh', (await copy(C, true)).data.since > y);
    const cost = []; const spy = { prepare: x => db.prepare(x), batch: async l => { const x = await db.batch(l); cost.push(x[0].meta.rows_written / 100); return x; } }, now = async () => db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first(), hundred = at => new Request('https://x', { method: 'POST', body: JSON.stringify({ schema: 2, changes: Array.from({ length: 100 }, (_, i) => ({ ...rec('r' + i), at })) }) });
    await rawPush(hundred(T), { ...await now(), set: USUAL, also: [] }, { DB: spy }); await rawPush(hundred(T + 1), { ...await now(), set: USUAL, also: [] }, { DB: spy }); await rawPush(hundred(T + 1), { ...await now(), set: USUAL, also: [] }, { DB: spy }); ok('what one change costs the database: 2 writes, none when it is the same', cost.join() === '2,2,0', cost);
    const { DEFAULTS } = await import('../src/settings.js'); ok('... so everybody\'s copies leave at least 40,000 of the 100,000 free writes a day for sign-in and the AI', DEFAULTS.syncOn === true && DEFAULTS.syncDay * Math.max(...cost) <= 60000);
    const used = await db.prepare('SELECT changes FROM copy_days').first('changes'); await settings({ syncDay: used + 2 }); ok('the room everybody shares for one day', (await push(C, [rec('x1'), rec('x2'), rec('x3')])).code === 'copy_busy' && (await push(C, [rec('x1'), rec('x2')])).status === 200 && (await push(C, [rec('x3')])).code === 'copy_busy' && (await pull(C)).status === 200); await settings({ syncDay: 30000 });
    await call('DELETE', '/v1/me', { token: C }); ok('deleting the account takes the copy with it', await left() === 0); }

  // ---------- limits, sign-out, delete ----------
  await db.prepare('UPDATE users SET day_changes = ? WHERE id = (SELECT user_id FROM identities WHERE subject = ?)').bind(DAY_CHANGES, 'friend').run();
  ok('daily limit', (await push(B, [good])).code === 'daily_limit');
  await db.prepare('UPDATE users SET day = day - 1').run();
  ok('… starts again the next day', (await push(B, [good])).status === 200);
  const twins = await Promise.all([signIn('twin'), signIn('twin')]);
  ok('two first sign-ins at once = one account', twins.every(x => x.status === 200) && twins[0].data.user.id === twins[1].data.user.id, twins.map(x => x.data));
  await settings({ maxUsers: 4 });
  ok('no more accounts than the limit', (await signIn('fifth')).code === 'full' && (await signIn('petros')).status === 200);
  await db.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = ?').bind(Date.now() + 864e5, a1.data.user.id).run();
  await pull(A, 0, 3);
  ok('using the app keeps you signed in', (await db.prepare('SELECT max(expires_at) AS m FROM sessions WHERE user_id = ?').bind(a1.data.user.id).first('m')) > Date.now() + 170 * 864e5);
  await call('POST', '/v1/auth/signout', { token: A2 });
  ok('sign-out ends that device only', (await pull(A2, 0, 3)).code === 'signed_out' && (await pull(A, 0, 3)).status === 200);
  ok('delete my account', (await call('DELETE', '/v1/me', { token: A })).status === 200 && (await pull(A, 0, 3)).code === 'signed_out');
  const left = await Promise.all(['records', 'sessions', 'identities'].map(t => db.prepare(`SELECT count(*) AS n FROM ${t} WHERE user_id = ?`).bind(a1.data.user.id).first('n')));
  ok('… leaves nothing behind, and others keep theirs', left.join() === '0,0,0' && (await pull(B)).data.changes.length > 0, left);
  // ---------- everybody's AI ----------
  const room = () => call('GET', '/control/api/overview', { token: owner });
  const friend = await db.prepare('SELECT user_id FROM identities WHERE subject = ?').bind('friend').first('user_id');
  const ask = (o = {}, token = B) => call('POST', '/ai/v1/messages', { headers: { 'x-api-key': token, 'anthropic-version': '2023-06-01' }, body: { model: 'claude-haiku-5-5', max_tokens: 4500, messages: [{ role: 'user', content: 'hi' }], ...o } });
  const settle = () => new Promise(r => setTimeout(r, 150));
  const set = v => call('PATCH', '/control/api/users/' + friend, { token: owner, body: v });
  const mine = async () => (await room()).data.users.find(u => u.id === friend);
  const agree = (token, o = {}) => call('POST', '/v1/me/consent', { token, body: { yes: true, adult: true, text: 1, ...o } });
  ok('refused: a yes without 18+, to another text, or no yes at all', (await agree(B, { adult: undefined })).code === 'bad_value' && (await agree(B, { text: 0 })).code === 'update_app' && (await agree(B, { yes: 'x' })).code === 'bad_value' && (await ask()).code === 'ai_consent');
  await agree(B); await agree(B);
  let q = await ask({ system: 's', output_config: { effort: 'low' }, tools: [{ type: 'web_search_20260318', name: 'web_search' }], service_tier: 'x' });
  ok('the AI answers through the server', q.status === 200 && q.data.content[0].text === 'Γεια', q.data);
  ok('Claude gets the real key, never the person\'s token', claude.last.key === 'sk-real' && !JSON.stringify(claude.last).includes(B));
  ok('only what the app needs is passed on', Object.keys(claude.last.body).sort().join() === 'max_tokens,messages,model,output_config,stream,system', claude.last.body);
  await settle(); let u = await mine();
  ok('counted: 1 request, $0.00037', u.today === 1 && u.requests === 1 && u.micros === 370, u);
  q = await ask({ stream: true });
  ok('a streamed answer arrives whole', q.status === 200 && q.headers.get('content-type') === 'text/event-stream' && q.text.includes('message_stop'));
  await settle(); u = await mine();
  ok('… and is counted the same', u.micros === 740 && u.today === 2, u);
  await ask({ model: 'claude-sonnet-5-5' }); await settle(); u = await mine();
  ok('the stronger model costs its own price', u.micros === 740 + 2000 + 200 + 5000, u.micros);
  claude.usage = { input_tokens: 100001, output_tokens: 1000 }; await ask(); await settle();
  ok('a very long question costs the higher price', (await mine()).micros === u.micros + 50001 + 2500, (await mine()).micros - u.micros);
  claude.usage = { input_tokens: 1000, output_tokens: 100 };
  let n = claude.calls;
  ok('refused: another model', (await ask({ model: 'claude-opus-5-6' })).status === 400 && (await ask({ model: 'toString' })).status === 400);
  ok('refused: not signed in', (await ask({}, 'x')).status === 401 && (await ask({}, '0'.repeat(64))).data.error.type === 'authentication_error');
  await ask({ max_tokens: 9e5 }); ok('an endless answer is cut to size', claude.last.body.max_tokens === 12000);

  // limits
  n = claude.calls;
  await set({ aiOn: false }); q = await ask(); ok('AI off for one person', q.status === 403 && q.code === 'ai_not_allowed'); await set({ aiOn: null });
  await settings({ aiOn: false }); ok('AI off for everybody', (await ask()).code === 'ai_paused'); await settings({ aiOn: true });
  await set({ aiMonth: 1 }); q = await ask(); ok('month limit of one person', q.status === 429 && q.code === 'ai_month_limit' && +q.headers.get('retry-after') > 0); await set({ aiMonth: null });
  await settings({ aiTotal: 1 }); ok('month limit of everybody', (await ask()).code === 'ai_total_limit'); await settings({ aiTotal: 5e6 });
  ok('none of these reached Claude (no cost)', claude.calls === n);
  await set({ aiDay: (await mine()).today + 3 });
  const rush = await Promise.all(Array.from({ length: 10 }, () => ask()));
  ok('day limit holds with 10 requests at once', rush.filter(x => x.status === 200).length === 3 && rush.filter(x => ['ai_day_limit', 'ai_busy'].includes(x.code)).length === 7 && claude.calls === n + 3, rush.map(x => x.code || x.status));
  await set({ aiDay: null }); await settle(); const day0 = (await mine()).today;
  claude.fail = [529, 'Overloaded']; q = await ask(); ok('Claude is busy: the app hears it', q.status === 529 && q.headers.get('retry-after') === '7'); await settle(); ok('… and the question of today is given back', (await mine()).today === day0, [day0, (await mine()).today]);
  claude.fail = [400, 'prompt is too long']; await ask(); await settle(); ok('… but not when the question itself was wrong', (await mine()).today === day0 + 1);
  claude.fail = [401, 'invalid x-api-key']; q = await ask(); ok('a problem with the shared key is not blamed on the person', q.status === 503 && q.code === 'ai_key'); claude.fail = null;
  ok('allowed from the phone app', /x-api-key.*anthropic-version/.test((await call('OPTIONS', '/ai/v1/messages', { origin: 'https://localhost' })).headers.get('access-control-allow-headers')));

  // ---------- control room ----------
  ok('control room: wrong password', (await call('GET', '/control/api/overview', { token: 'nope' })).code === 'wrong_password' && (await call('GET', '/control/api/overview', { token: B })).status === 401 && (await call('GET', '/control/api/overview')).status === 401);
  ok('… and never from another website', !(await call('GET', '/control/api/overview', { token: owner, origin: 'https://localhost' })).headers.get('access-control-allow-origin'));
  await settle(); const o = await room(), all = JSON.stringify(o.data);
  ok('it shows problems and changes', o.data.events.some(e => /401/.test(e.text)) && o.data.events.some(e => e.kind === 'control'), o.data.events.slice(0, 4));
  ok('changes are written in plain words', o.data.events.some(e => e.text === 'AI cost a month → general') && o.data.events.some(e => e.text === 'General: AI → off'));
  ok('it never shows keys, tokens or saved data', !all.includes('sk-real') && !all.includes(B) && !all.includes('ωωω') && !all.includes('token_hash'));
  const sum = k => o.data.usage.reduce((a, x) => a + x[k], 0);
  ok('its totals add up', sum('micros') === o.data.total.micros && sum('requests') === o.data.total.requests && sum('failed') === 3, { usage: o.data.usage, total: o.data.total });
  const one = await call('GET', '/control/api/users/' + friend, { token: owner });
  ok('one person: use and amount saved', one.data.usage.length === 2 && one.data.active.length === 1 && one.data.devices.length > 0 && one.data.devices.every(d => /^[0-9a-f]{16}$/.test(d.id)) && one.data.records === 1208, one.data);
  for (const bad of [{ aiDay: -1 }, { aiDay: 1.5 }, { aiDay: '5' }, { id: 'x' }, {}, { label: '' }, { name: 'x' }]) ok('refused change: ' + JSON.stringify(bad), (await set(bad)).code === 'bad_value');
  await call('GET', '/v1/me', { token: B, headers: { 'x-app': 'ios/0.9.1' } });
  ok('it shows app versions', (await room()).data.devices.some(d => d.app === 'ios/0.9.1'));
  await settings({ signups: false }); ok('sign-ups closed', (await signIn('late')).code === 'full'); await settings({ signups: true });
  await set({ blocked: true }); ok('a blocked person is refused everywhere', (await pull(B)).code === 'blocked' && (await ask()).status === 403); await set({ blocked: false });
  ok('… and let in again', (await pull(B)).status === 200);
  // ---------- the bigger control room ----------
  const api = (m, p, body) => call(m, '/control/api' + p, { token: owner, body });
  const tile = async (area, k) => ((await room()).data.traffic.find(t => t.area === area) || {})[k] || 0;
  ok('traffic is counted by area, wrong passwords too', await tile('sync', 'requests') > 20 && await tile('ai', 'refused') > 0 && await tile('door', 'refused') >= 2, (await room()).data.traffic);
  const tr = await api('GET', '/traffic'); ok('… by hour and by day', tr.data.hours.length > 0 && tr.data.days.some(d => d.area === 'signin' && d.requests > 5), tr.data);
  await ask({}, B); await call('POST', '/ai/v1/messages', { headers: { 'x-api-key': B, 'x-job': 'coach-gym' }, body: { model: 'claude-haiku-5-5', max_tokens: 10, messages: [] } });
  await call('POST', '/ai/v1/messages', { headers: { 'x-api-key': B, 'x-job': 'my secret' }, body: { model: 'claude-haiku-5-5', max_tokens: 10, messages: [] } }); await settle();
  { const files = d => fs.readdirSync(path.join(dir, '..', d), { withFileTypes: true }).flatMap(f => f.name === 'vendor' ? [] : f.isDirectory() ? files(d + '/' + f.name) : f.name.endsWith('.js') ? [d + '/' + f.name] : []);
    const names = [...new Set(files('js').flatMap(f => [...fs.readFileSync(path.join(dir, '..', f), 'utf8').matchAll(/\btask: (?:fix \? '([\w-]+)' : )?'([\w-]+)'/g)].flatMap(m => [m[1], m[2]]).filter(Boolean)))], lost = names.flatMap(x => [x, x + '-tools', x + '-retry', x + '-check']).filter(x => jobOf(x) === 'other');
    ok('every helper of the app has its own line in the control room', names.length >= 12 && names.includes('food-coach-fix') && lost.length === 0 && jobOf('food-coach-fix') === 'food-coach' && jobOf('my-tools') === 'other', { names, lost }); }
  let jobs = [...new Set((await room()).data.usage.map(x => x.job))].sort().join();
  ok('AI use per helper, only names from the list', jobs === 'coach-gym,other', jobs);
  ok('requests stopped by a limit are counted apart', (await room()).data.usage.reduce((a, x) => a + x.refused, 0) === 12, (await room()).data.usage.reduce((a, x) => a + x.refused, 0));
  ok('active people per day', (await room()).data.active.reduce((a, x) => a + x.n, 0) >= 1, (await room()).data.active);
  // the stronger model gives way
  await settings({ smart: false }); await ask({ model: 'claude-sonnet-5-5' }); ok('smart models off: the fast one answers', claude.last.body.model === 'claude-haiku-5-5'); await settings({ smart: true });
  await ask({ model: 'claude-sonnet-5-5' }); ok('… and on again', claude.last.body.model === 'claude-sonnet-5-5'); await settle();
  await settings({ aiTotal: Math.ceil((await room()).data.total.micros / 0.85) }); await ask({ model: 'claude-sonnet-5-5' }); ok('budget saver: from 80% on, the fast one answers', claude.last.body.model === 'claude-haiku-5-5'); await settings({ saverAt: 0 });
  await ask({ model: 'claude-sonnet-5-5', max_tokens: 10 }); ok('… unless it is switched off', claude.last.body.model === 'claude-sonnet-5-5'); await settings({ saverAt: 80, aiTotal: 5e6 }); await settle();
  // pause, extra, notes
  await settings({ pausedUntil: Date.now() + 6e4 }); ok('AI paused for a while', (await ask()).code === 'ai_paused' && (await room()).data.aiIsOn === false); await settings({ pausedUntil: Date.now() - 1 }); ok('… comes back by itself', (await ask()).status === 200); await settle();
  await set({ aiDay: 1 }); ok('day used up', (await ask()).code === 'ai_day_limit'); await api('POST', `/users/${friend}/extra`, { today: true }); ok('a fresh day', (await ask()).status === 200); await set({ aiDay: null }); await settle();
  await set({ aiMonth: 1 }); await api('POST', `/users/${friend}/extra`, { bonus: 250000 }); await api('POST', `/users/${friend}/extra`, { bonus: 250000 }); ok('more money for this month, added up', (await mine()).limits.month === 500001 && (await ask()).status === 200, (await mine()).limits);
  await db.prepare("UPDATE users SET ai_bonus_month = '2020-01'").run(); ok('… is gone next month', (await mine()).limits.month === 1); await set({ aiMonth: null });
  // the owner's own name for somebody stays in the control room
  { const app = async () => (await call('GET', '/v1/me', { token: B })).data.user.name, real = await app(); await set({ label: 'Noisy neighbour' }); const m = await mine(), l = (await room()).data;
    ok('the owner\'s own name for somebody is seen in the control room only', m.name === 'Noisy neighbour' && m.realName === real && m.own.label === 'Noisy neighbour' && l.events[0].name === 'Noisy neighbour' && await app() === real && real !== 'Noisy neighbour', { m, app: await app() });
    ok('… and is in their copy of the data', (await call('GET', '/v1/me/data', { token: B })).data.account.nameTheOwnerGaveYou === 'Noisy neighbour'); await api('POST', `/events/${l.events[0].id}/undo`, {}); ok('… and can be undone', (await mine()).name === real); }
  { const x = await signIn('renamed', { name: 'Old Name' }); await signIn('renamed', { name: 'New Name' }); await signIn('renamed', { name: '' }); ok('a name changed at Google is changed here at the next sign-in', (await call('GET', '/v1/me', { token: x.data.token })).data.user.name === 'New Name'); await call('DELETE', '/v1/me', { token: x.data.token }); }
  await set({ memo: 'my cousin' }); ok('a note about a person', (await mine()).memo === 'my cousin');
  for (const bad of [{ bonus: -1 }, { bonus: 1.5 }, { today: false }, {}]) ok('refused extra: ' + JSON.stringify(bad), (await api('POST', `/users/${friend}/extra`, bad)).code === 'bad_value');
  // new people wait for an OK
  await settings({ aiNeedsOk: true }); const nw = await signIn('newbie'), N = nw.data.token; await settings({ aiNeedsOk: false }); await agree(N);
  ok('a new person waits for the OK', (await ask({}, N)).code === 'ai_waiting' && (await call('GET', '/v1/me', { token: N })).data.ai.waiting === true);
  await api('PATCH', '/users/' + nw.data.user.id, { aiOn: null }); ok('… and gets the AI with it', (await ask({}, N)).status === 200 && !(await room()).data.users.find(x => x.id === nw.data.user.id).waiting);
  // devices, activity, checks
  const dv = (await api('GET', '/users/' + friend)).data.devices, B2 = (await signIn('friend')).data.token;
  await api('POST', `/users/${friend}/signout`, { device: dv[0].id }); ok('one device signed out, the other stays', (await pull(B)).code === 'signed_out' && (await pull(B2)).status === 200);
  B = B2;
  const ev = await api('GET', '/events?kind=person'); ok('activity can be filtered', ev.data.events.length > 2 && ev.data.events.every(e => e.kind === 'person') && ev.data.events.some(e => /^Joined with Google/.test(e.text)) && ev.data.events.some(e => /^Used all \d+ AI requests/.test(e.text)), ev.data.events.map(e => e.text));
  const e2 = await api('GET', '/events?before=' + ev.data.events[0].id); ok('… and paged', e2.data.events.length && e2.data.events.every(e => e.id < ev.data.events[0].id));
  const ck = await api('POST', '/check', {}); ok('the check finds everything working', ck.data.checks.length === 3 && ck.data.checks.every(c => c.ok), ck.data);
  // what the app is told
  await settings({ notice: 'Back at 20:00', noticeEl: 'Επιστροφή στις 20:00' }); const meB = (await call('GET', '/v1/me', { token: B })).data;
  ok('the app gets its limits and the message to everybody', meB.notice.el === 'Επιστροφή στις 20:00' && meB.ai.ready && meB.ai.on && meB.ai.day === 50 && meB.ai.month > 0 && meB.ai.month < 1 && meB.user.name === 'Γιώργος', meB);
  const cf = await call('GET', '/v1/config', { origin: 'https://petrosvertz.github.io' }); ok('public address: the website\'s Google id, nothing secret', cf.data.google === 'web-id' && cf.data.ai === true && cf.data.copy === true && cf.data.hub === true && Object.keys(cf.data).length === 4 && !!cf.headers.get('access-control-allow-origin'), cf.data);
  // the demo (public/control/demo.js) must look like the real thing: same fields everywhere
  const { api: fake } = await import('../public/control/demo.js'), shape = x => Array.isArray(x) ? [x.length ? shape(x[0]) : null] : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])])) : 0;
  const differs = (a, b, at = '') => a === null || b === null ? [] : typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) ? [at] : typeof a !== 'object' ? [] : Array.isArray(a) ? differs(a[0], b[0], at + '[]') : [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => k in a && k in b ? differs(a[k], b[k], at + '.' + k) : [at + '.' + k]);
  const fakeId = (await fake('GET', '/overview?days=30')).users[0].id, pairs = [['/overview?days=30&since=1'], ['/safety'], ['/traffic'], ['/events?kind=person'], ['/users/' + friend, '/users/' + fakeId]];
  await db.prepare("INSERT INTO hubs (user_id, name, lower, code, agreed_at, agreed_to) VALUES (?, 'F', 'f', 'AAAAA', 1, 1)").bind(friend).run();
  const off = []; for (const [real, made] of pairs) off.push(...differs(shape({ ...(await api('GET', real)).data, rules: 0 }), shape({ ...await fake('GET', made || real), rules: 0 })));
  ok('the demo has the same fields as the real server', off.length === 0, off);
  // nonce
  await settings({ maxUsers: 50 });
  const nn = async (claims, nonce) => (await call('POST', '/v1/auth/signin', { body: { provider: 'google', idToken: await idToken('petros', claims), nonce } })).status;
  const h = Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from('w1'))).toString('hex');
  ok('one-time word: right, or its fingerprint', await nn({ nonce: 'w1' }, 'w1') === 200 && await nn({ nonce: h }, 'w1') === 200);
  ok('refused: another or no one-time word', await nn({ nonce: 'w1' }, 'w2') === 401 && await nn({ nonce: 'w1' }) === 401 && await nn({}, 'w1') === 401);
  // the nightly clean-up
  await db.prepare("INSERT INTO traffic VALUES (1, 1, 'ai', 1, 0, 0, 1)").run(); await db.prepare('INSERT INTO active_days VALUES (?, 1)').bind(friend).run();
  await (await mf.getWorker()).scheduled({ cron: '17 3 * * *' }); await settle();
  ok('the nightly clean-up removes only old counts', await db.prepare('SELECT count(*) AS n FROM traffic WHERE day = 1').first('n') === 0 && await db.prepare('SELECT count(*) AS n FROM active_days').first('n') > 0 && await db.prepare('SELECT count(*) AS n FROM traffic').first('n') > 0);
  await db.prepare('INSERT INTO users (id, created_at, last_seen) VALUES (?, 1, ?), (?, 1, ?)').bind('unused', Date.now() - 731 * 864e5, 'used', Date.now() - 700 * 864e5).run(); await db.prepare("INSERT INTO gone (who, until, month, requests, micros, used_day, used, blocked) VALUES ('old', 5, '2020-01', 1, 1, 1, 1, 0)").run();
  await (await mf.getWorker()).scheduled({ cron: '17 3 * * *' }); await settle();
  ok('… and accounts nobody used for two years', (await db.prepare("SELECT group_concat(id) AS x FROM users WHERE id IN ('unused', 'used')").first('x')) === 'used' && (await room()).data.events[0].text === 'An account that nobody used for two years was deleted' && await db.prepare("SELECT count(*) AS n FROM gone WHERE who = 'old'").first('n') === 0, (await room()).data.events[0]);
  await db.prepare("DELETE FROM users WHERE id = 'used'").run();
  // a deleted account leaves its number in the list of events for 8 days (server-undo needs it for 7), then not even that
  { const D = (await signIn('leaves soon')).data, id = D.user.id, num = () => db.prepare('SELECT count(*) AS n FROM events WHERE user_id = ?').bind(id).first('n'), night = async () => { await (await mf.getWorker()).scheduled({ cron: '17 3 * * *' }); await settle(); };
    await call('DELETE', '/v1/me', { token: D.token }); await night(); const fresh = await num(); await db.prepare('UPDATE events SET at = ? WHERE user_id = ?').bind(Date.now() - 9 * 864e5, id).run(); const others = () => db.prepare('SELECT count(*) AS n FROM events WHERE user_id IN (SELECT id FROM users)').first('n'), n = await others(); await night();
    ok('a deleted account: its number stays for a week, for server-undo, then goes', fresh === 1 && await num() === 0 && n > 0 && await others() === n, [fresh, await num(), n]); }

  // ---------- money: nobody gets past a limit ----------
  {
  await settle(); await settings({ aiTotal: 1e8, aiDayTotal: 0, saverAt: 0 }); await set({ aiMonth: null, aiDay: 10000 }); await agree(B);
  const calm = async () => { for (let i = 0; i < 40; i++) { await settle(); if (!await db.prepare('SELECT count(*) AS n FROM ai_holds').first('n')) return; } };
  const all = async () => (await room()).data.total.micros, long = 'a'.repeat(200000), usage0 = claude.usage; await calm();
  claude.wait = 250; let many = await Promise.all(Array.from({ length: 9 }, () => ask())); await calm();
  ok('at most five questions of one person at the same moment', many.filter(x => x.status === 200).length === 5 && many.filter(x => x.code === 'ai_busy' && x.status === 429).length === 4, many.map(x => x.code || x.status));
  // each of these costs as much as it possibly can: 1.23 cents. 3 cents are left (and one cent more is tolerated)
  claude.usage = { input_tokens: 0, cache_creation_input_tokens: 80000, output_tokens: 4500 }; claude.size = 80000; const had = (await mine()).micros; await set({ aiMonth: had + 30000 });
  many = await Promise.all(Array.from({ length: 5 }, () => ask({ messages: [{ role: 'user', content: long }] }))); await calm(); const has = (await mine()).micros;
  ok('many dear questions at once cannot pass the limit of a person', many.filter(x => x.status === 200).length === 3 && has > had && has <= had + 40000, { codes: many.map(x => x.code || x.status), cost: has - had });
  await set({ aiMonth: null }); const all0 = await all(); await settings({ aiTotal: all0 + 30000 }); many = await Promise.all(Array.from({ length: 5 }, () => ask({ messages: [{ role: 'user', content: long }] }))); await calm();
  ok('… nor the budget for everybody', many.filter(x => x.status === 200).length === 3 && await all() <= all0 + 40000, { codes: many.map(x => x.code || x.status), cost: await all() - all0 }); await settings({ aiTotal: 1e8 });
  // nobody knows how long the question is: then the most it can be counts, one token for each byte
  claude.size = 0; await set({ aiMonth: (await mine()).micros + 30000 }); const c9 = claude.calls; q = await ask({ messages: [{ role: 'user', content: long }] }); ok('near a limit, a question of unknown size is not sent', q.code === 'ai_month_limit' && claude.calls === c9, q.data);
  { let end; claude.silent = new Promise(r => { end = r; }); claude.size = 'silent'; const t0 = Date.now(); q = await ask({ messages: [{ role: 'user', content: long }] }); ok('… nor does anybody wait long for the counter', q.code === 'ai_month_limit' && Date.now() - t0 < 5000, Date.now() - t0); end(); claude.size = 0; }
  // text made of symbols: nearly one token per byte, five times as dear as it looks
  { const sym = '\u00a7'.repeat(120000), had = (await mine()).micros; claude.usage = { input_tokens: 0, cache_creation_input_tokens: 240000, output_tokens: 1 }; claude.size = 240000; await set({ aiMonth: had + 60000 });
    many = await Promise.all(Array.from({ length: 5 }, () => ask({ max_tokens: 1, messages: [{ role: 'user', content: sym }] }))); await calm(); ok('symbols cannot pass the limit either', (await mine()).micros <= had + 70000 && many.every(x => x.code === 'ai_month_limit'), { codes: many.map(x => x.code || x.status), cost: (await mine()).micros - had });
    await set({ aiMonth: had + 170000 }); many = await Promise.all(Array.from({ length: 3 }, () => ask({ max_tokens: 1, messages: [{ role: 'user', content: sym }] }))); await calm(); ok('… and one that fits is answered', many.filter(x => x.status === 200).length === 1 && (await mine()).micros <= had + 180000, many.map(x => x.code || x.status)); await set({ aiMonth: null }); }
  claude.size = 0; claude.usage = { input_tokens: 0, cache_creation_input_tokens: 80000, output_tokens: 4500 };
  { const a = claude.asked; await ask(); ok('far from a limit nobody waits for the counter', claude.asked === a); await calm(); }
  const today = async () => (await room()).data.usage.filter(x => x.day === Math.floor(Date.now() / 864e5)).reduce((a, x) => a + x.micros, 0); await settings({ aiDayTotal: await today() }); q = await ask(); ok('the brake for one day', q.status === 429 && q.code === 'ai_total_day', q.data); await settings({ aiDayTotal: 0 }); ok('… can be switched off', (await ask()).status === 200); await calm();
  await set({ aiMonth: (await mine()).micros + 30000 }); await ask({ model: 'claude-sonnet-5-5' }); ok('too dear for what is left: the fast model answers', claude.last.body.model === 'claude-haiku-5-5', claude.last.body.model); await set({ aiMonth: null }); await calm();
  // the phone hangs up
  claude.wait = 700; const c0 = await all(), hang = new AbortController(); const gone1 = mf.dispatchFetch('https://api.test/ai/v1/messages', { method: 'POST', signal: hang.signal, headers: { 'x-api-key': B }, body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 4500, messages: [{ role: 'user', content: 'hi' }] }) }).catch(() => null); setTimeout(() => hang.abort(), 250); await gone1;
  ok('while an answer is written, the most it can cost is set aside', (await room()).data.held.micros > 0); await calm(); ok('the phone hangs up: the answer is counted', await all() === c0 + 12250, await all() - c0); claude.wait = 0;
  const holdRow = (id, seen) => db.prepare('INSERT INTO ai_holds (id, user_id, month, day, model, job, micros, seen, at) VALUES (?, ?, ?, ?, ?, ?, 7000, ?, ?)').bind(id, friend, new Date().toISOString().slice(0, 7), Math.floor(Date.now() / 864e5), 'claude-haiku-5-5', 'other', seen, Date.now() - 11 * 60e3).run();
  const c1 = await all(), m1 = (await mine()).micros; await holdRow('h1', null); await holdRow('h2', 500); ok('an answer that was never finished counts with what it can have cost', await all() === c1 + 7500 && (await mine()).micros === m1 + 7500 && (await room()).data.held.n === 0, await all() - c1);
  { const c = await all(), m = (await mine()).micros; await holdRow('h3', 900); let both; const seen = [], meet = new Promise(r => { both = r; });   // two control rooms read the list before either has counted
    const slow = { prepare: x => db.prepare(x), batch: async x => { seen.push(1); if (seen.length === 2) both(); await meet; return db.batch(x); } }; await Promise.all([countLost({ DB: slow }), countLost({ DB: slow })]); ok('… once, however many control rooms are open', await all() === c + 900 && (await mine()).micros === m + 900, await all() - c); }
  { claude.wait = 600; const c = await all(), late = ask(); await new Promise(r => setTimeout(r, 250)); await db.prepare('UPDATE ai_holds SET at = 1').run(); const most = await db.prepare('SELECT micros FROM ai_holds').first('micros'); await room(); await late; claude.wait = 0; await settle(); ok('… also when the answer comes after all', most > 0 && await all() === c + most, { most, cost: await all() - c }); }
  for (const cut of ['end', 'error']) { const c = await all(), t0 = (await mine()).today; claude.cut = cut; claude.usage = { input_tokens: 1000, output_tokens: 4000 }; await ask({ stream: true }); claude.cut = null; await calm(); const cost = await all() - c; ok(`an answer that breaks (${cut}) counts with what was written`, cost > 100 + 1900 && cost < 100 + 2300 && (await mine()).today === t0, cost); }
  claude.usage = { input_tokens: 0, cache_creation_input_tokens: 80000, output_tokens: 4500 };
  // the connection to Claude breaks
  const d0 = (await mine()).today; claude.fail = 'dead'; q = await ask(); claude.fail = null; await calm(); ok('Claude cannot be reached: said, and the question is given back', q.status >= 500 && (await mine()).today === d0, { s: q.status, c: q.code });
  // what may be sent on
  const bad = { 'a tool answer': [{ type: 'tool_result', tool_use_id: 'x', content: 'y' }], 'a file': [{ type: 'document', source: { type: 'url', url: 'https://x.test' } }], 'a photo from the web': [{ type: 'image', source: { type: 'url', url: 'https://x.test/a.jpg' } }], 'something else': [null] }, c2 = claude.calls;
  for (const [k, content] of Object.entries(bad)) ok('not passed on: ' + k, (await ask({ messages: [{ role: 'user', content }] })).code === 'bad_request');
  ok('not passed on: too long, too many photos, another role', (await ask({ messages: [{ role: 'user', content: 'a'.repeat(420000) }] })).code === 'too_large' && (await ask({ messages: [{ role: 'user', content: Array(11).fill({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'aa' } }) }] })).code === 'too_large' && (await ask({ messages: [{ role: 'system', content: 'x' }] })).code === 'bad_request' && claude.calls === c2);
  await ask({ system: [{ type: 'text', text: 's', cache_control: { type: 'ephemeral', ttl: '1h' } }], messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'aa' } }, { type: 'text', text: 'x' }] }] });
  ok('text is stored for five minutes, never for the dear hour', JSON.stringify(claude.last.body.system) === '[{"type":"text","text":"s","cache_control":{"type":"ephemeral"}}]' && claude.last.body.messages[0].content[0].source.data === 'aa', claude.last.body);
  ok('… and if it ever is, it counts at its own price', costOf('claude-haiku-5-5', { cache_creation_input_tokens: 1000, cache_creation: { ephemeral_1h_input_tokens: 1000 } }).micros === 200 && costOf('claude-haiku-5-5', { cache_creation_input_tokens: 1000 }).micros === 125);
  claude.usage = usage0; await calm();

  // ---------- Undo, the safety page, since your last visit ----------
  const log = async () => (await api('GET', '/events')).data.events, last1 = async () => (await log()).find(e => e.kind === 'control'), undo = id => api('POST', `/events/${id}/undo`);
  await settings({ aiDay: 77, smart: false }); let e1 = await last1(); ok('a change can be taken back', e1.undo === 1 && (await undo(e1.id)).status === 200 && (await room()).data.settings.aiDay === 50 && (await room()).data.settings.smart === true, e1);
  ok('… is written down, and only once', /^Undone\. General: AI requests a day → 50, smart AI models → on$/.test((await last1()).text) && (await undo(e1.id)).code === 'no_undo', (await last1()).text);
  await set({ aiDay: 5 }); e1 = await last1(); await set({ aiDay: 6 }); ok('… not when it was changed again since', (await undo(e1.id)).code === 'changed_since' && (await mine()).own.aiDay === 6); await undo((await last1()).id); ok('… one step after the other', (await mine()).own.aiDay === 5 && (await undo(e1.id)).status === 200 && (await mine()).own.aiDay === 10000, (await mine()).own);
  await set({ blocked: true }); await undo((await last1()).id); ok('a block can be undone', (await mine()).blocked === false); ok('nothing else can', (await undo((await log()).find(e => e.kind === 'person').id)).code === 'no_undo');
  const sf = (await api('GET', '/safety')).data; ok('the safety page: wrong passwords, who agreed, brakes', sf.door.length > 0 && sf.people.agreed >= 1 && sf.brakes === false && sf.tidiedAt > Date.now() - 6e4, sf);
  await api('PATCH', '/rules', { id: 'legal', done: true }); await api('PATCH', '/rules', { id: 'contact', done: true }); await api('PATCH', '/rules', { id: 'contact', done: false }); ok('the owner\'s own list keeps its ticks', Object.keys((await api('GET', '/safety')).data.rules).join() === 'legal' && (await api('PATCH', '/rules', { id: 'x', done: true })).code === 'bad_value');
  await Promise.all([settings({ aiDay: 61 }), settings({ maxUsers: 51 }), settings({ smart: false }), settings({ notice: 'x' })]); { const s = (await room()).data.settings; ok('changes at the same moment all stay', s.aiDay === 61 && s.maxUsers === 51 && s.smart === false && s.notice === 'x', s); } await settings({ aiDay: 50, maxUsers: 50, smart: true, notice: 'Back at 20:00' });
  await Promise.all(['prepaid', 'twofactor', 'google', 'risk'].map(id => api('PATCH', '/rules', { id, done: true }))); { const r = Object.keys((await api('GET', '/safety')).data.rules).sort().join(); ok('… ticks too', r === 'google,legal,prepaid,risk,twofactor', r); }
  const nws = (await api('GET', '/overview?days=7&since=' + (Date.now() - 36e5))).data.news; ok('news since the last visit, by kind, without the owner\'s own changes', nws.some(x => x.kind === 'person' && x.n > 1) && !nws.some(x => x.kind === 'control') && (await room()).data.news.length === 0, nws);

  // ---------- the database takes no changes any more (the free day is used up) ----------
  { await db.prepare("INSERT INTO ai_holds (id, user_id, month, day, model, job, micros, at) VALUES ('stuck', 'nobody', '2020-01', 1, 'claude-haiku-5-5', 'other', 5, 5)").run(); await db.prepare("CREATE TRIGGER no_more BEFORE INSERT ON ai_month BEGIN SELECT RAISE(ABORT, 'no more writes today'); END").run();
    const r = await room(); ok('the control room opens although nothing can be saved, and says so', r.status === 200 && r.data.stuck === true && r.data.users.length > 0, r.data && r.data.error);
    const full = what => ['INSERT', 'UPDATE'].map(w => db.prepare(`CREATE TRIGGER ${what}_${w} BEFORE ${w} ON ${what} BEGIN SELECT RAISE(ABORT, 'Your account has exceeded D1''s free tier daily row write limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue.'); END`)), open = what => ['INSERT', 'UPDATE'].map(w => db.prepare(`DROP TRIGGER ${what}_${w}`)), problems = () => db.prepare("SELECT count(*) AS n FROM events WHERE kind = 'error'").first('n');
    await db.batch([...full('settings'), ...full('sessions')]); const p0 = await problems(), u = await room(), si = await signIn('too late today'); await settle(); ok('the free day is used up: the control room knows it, the app gets its own answer', u.status === 200 && u.data.stuck === 'used' && si.status === 503 && si.code === 'day_used' && await problems() === p0, { stuck: u.data.stuck, si: si.data }); await db.batch([...open('settings'), ...open('sessions')]);
    await db.prepare("INSERT INTO traffic VALUES (2, 1, 'ai', 1, 0, 0, 1)").run(); await (await mf.getWorker()).scheduled({ cron: '17 3 * * *' }); await settle(); ok('… and the nightly clean-up goes on', await db.prepare('SELECT count(*) AS n FROM traffic WHERE day = 2').first('n') === 0);
    await db.prepare('DROP TRIGGER no_more').run(); const w = await room(); ok('… and when it works again the question is counted', w.data.stuck === false && await db.prepare("SELECT count(*) AS n FROM ai_holds WHERE id = 'stuck'").first('n') === 0); await db.prepare("DELETE FROM ai_month WHERE month = '2020-01'").run(); }

  // ---------- deleting is no way around a limit; blocked people can still leave ----------
  const Q = async (sub = 'quitter') => { const x = await signIn(sub); if (x.data.token) await agree(x.data.token); return { id: x.data.user && x.data.user.id, t: x.data.token, code: x.code }; }, bye = t => call('DELETE', '/v1/me', { token: t }), ai = t => call('GET', '/v1/me', { token: t }).then(x => x.data.ai);
  let z = await Q(); await ask({}, z.t); await ask({}, z.t); await calm(); const spent = (await room()).data.users.find(x => x.id === z.id).micros; await api('PATCH', '/users/' + z.id, { aiMonth: 90000, aiDay: 9 }); await bye(z.t);
  const mark = (await db.prepare('SELECT * FROM gone').all()).results; ok('what stays after deleting: a fingerprint, the use, the limits', mark.length === 1 && /^[0-9a-f]{64}$/.test(mark[0].who) && !JSON.stringify(mark).includes('quitter') && !JSON.stringify(mark).includes(z.id) && mark[0].until > Date.now() + 360 * 864e5, mark);
  z = await Q(); let back = (await room()).data.users.find(x => x.id === z.id); ok('coming back: the month, the day and the limits go on', back.micros === spent && back.today === 2 && back.own.aiMonth === 90000 && back.own.aiDay === 9 && await db.prepare('SELECT count(*) AS n FROM gone').first('n') === 0, back);
  await api('PATCH', '/users/' + z.id, { aiOn: false }); await bye(z.t); z = await Q(); ok('AI off stays off', (await ai(z.t)).on === false && (await ask({}, z.t)).code === 'ai_not_allowed');
  await api('PATCH', '/users/' + z.id, { blocked: true, memo: 'was rude' }); ok('a blocked person: nothing works', (await call('GET', '/v1/me', { token: z.t })).code === 'blocked' && (await ask({}, z.t)).code === 'blocked' && (await agree(z.t)).code === 'blocked');
  { const has = () => db.prepare('SELECT agreed_to AS n FROM users WHERE id = ?').bind(z.id).first('n'), had = await has(), no = await call('POST', '/v1/me/consent', { token: z.t, body: { yes: false } }); ok('a blocked person can take the yes back, and not give it again', had === 1 && no.status === 200 && await has() === null && (await agree(z.t)).code === 'blocked' && await has() === null, { had, no: no.data }); }
  const data = await call('GET', '/v1/me/data', { token: z.t }); ok('… but they get a copy of everything about them, and nothing secret', data.status === 200 && data.data.account.noteByTheOwner === 'was rude' && data.data.account.signInWith[0].theirIdForYou === 'quitter' && data.data.account.blocked === true && data.data.history.length > 0 && !data.text.includes(z.t) && !/token_hash/.test(data.text), data.data);
  { const o = await api('GET', `/users/${z.id}/data`), hist = (await api('GET', '/users/' + z.id)).data.events; ok('the owner can save the same copy for somebody who asks, and that is noted', o.status === 200 && JSON.stringify(Object.keys(o.data)) === JSON.stringify(Object.keys(data.data)) && o.data.account.name === data.data.account.name && hist.some(e => /saved a copy/.test(e.text)) && (await call('GET', `/control/api/users/${z.id}/data`, { token: z.t })).code === 'wrong_password' && (await api('GET', '/users/00000000-0000-4000-8000-00000000dead/data')).status === 404, o); }
  ok('… and can delete their account', (await bye(z.t)).status === 200 && (await call('GET', '/v1/me', { token: z.t })).code === 'signed_out'); ok('… which does not lift the block', (await Q()).code === 'blocked');
  { const s = (await api('GET', '/safety')).data.gone.shut; ok('the owner sees that somebody is shut out, without a name', s.length === 1 && Object.keys(s[0]).join() === 'id,at' && Math.abs(s[0].at - Date.now()) < 6e4, s); const l = await api('POST', `/gone/${s[0].id}/lift`), in2 = await Q();
    ok('… and can let them in again; the limits stay', l.status === 200 && !!in2.t && (await room()).data.users.find(x => x.id === in2.id).own.aiDay === 9 && (await api('POST', `/gone/${s[0].id}/lift`)).code === 'no_user' && (await api('GET', '/safety')).data.gone.shut.length === 0, in2);
    // everything in the copy: what the owner wrote and removed, and extra money
    const P = '/users/' + in2.id; await api('PATCH', P, { memo: 'an old secret note' }); await api('PATCH', P, { memo: null }); await api('POST', P + '/extra', { bonus: 250000 }); const c = await call('GET', '/v1/me/data', { token: in2.t }); ok('Get My Data has the removed note and the extra money too', c.text.includes('an old secret note') && c.data.account.noteByTheOwner === null && c.data.sharedAI.extraThisMonthInDollars === .25, c.data);
    await api('PATCH', P, { blocked: true }); await bye(in2.t); ok('blocked again', (await Q()).code === 'blocked'); }
  await db.prepare('UPDATE gone SET until = 5').run(); ok('… until it has run out', !!(await Q()).t);
  z = await Q('never used'); await bye(z.t); ok('nothing at all stays of somebody without use or limits', await db.prepare('SELECT count(*) AS n FROM gone WHERE until > 5').first('n') === 0);
  // one person cannot push the owner's own list out
  z = await Q('restless'); const mineNow = () => db.prepare("SELECT count(*) AS n FROM events WHERE kind = 'control'").first('n'), own0 = await mineNow(), sw = []; for (let i = 0; i < 30; i++) sw.push((await call('POST', '/v1/me/consent', { token: z.t, body: { yes: false } })).status, (await agree(z.t)).code || 'yes');
  const lines = await db.prepare("SELECT count(*) AS n FROM events WHERE user_id = ? AND kind = 'person'").bind(z.id).first('n'); ok('yes and no all day long: written down twenty times, then the no stays', lines <= 21 && sw.at(-1) === 'slow_down' && sw.filter(x => x === 200).length === 30 && (await ai(z.t)).agreed === false, { lines, last: sw.slice(-4) });
  await db.prepare("WITH RECURSIVE k(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM k WHERE i < 1500) INSERT INTO events (at, kind, text) SELECT ?, 'person', 'x' FROM k").bind(Date.now()).run(); for (let i = 0; i < 25; i++) await settings({ aiDay: 60 + i % 2 }); await settle(); const people1 = await db.prepare("SELECT count(*) AS n FROM events WHERE kind = 'person'").first('n'); ok('the newest 1,000 of each kind stay, so the owner\'s changes and their Undo do', await mineNow() === own0 + 25 && people1 === 1000, [own0, await mineNow(), people1]); await settings({ aiDay: 50 });
  // deleted in the middle of an answer
  z = await Q('in a hurry'); claude.wait = 400; const before2 = await all(), run = ask({}, z.t); await new Promise(r => setTimeout(r, 200)); await bye(z.t); await run; claude.wait = 0; await calm();
  ok('deleting in the middle of an answer hides no cost', await all() > before2 && await db.prepare('SELECT count(*) AS n FROM ai_usage WHERE user_id = ?').bind(z.id).first('n') === 0 && await db.prepare('SELECT count(*) AS n FROM ai_month WHERE user_id = ?').bind(z.id).first('n') === 0 && await db.prepare('SELECT max(micros) AS n FROM gone WHERE until > 5').first('n') > 0, await all() - before2);

  // ---------- messages to the owner's own phone ----------
  {
    const EC = { name: 'ECDH', namedCurve: 'P-256' }, key = async (pub, own) => { const p = raw(pub), jwk = { kty: 'EC', crv: 'P-256', x: b64u(p.slice(1, 33)), y: b64u(p.slice(33)) }; return { publicKey: await crypto.subtle.importKey('raw', p, EC, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: own }, EC, false, ['deriveBits']) }; };
    // the worked example in RFC 8291, section 5
    const rfc = await lock('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, await key('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), raw('DGv6ra1nlYgDCS1FRnbzlw'));
    ok('a message is locked exactly as in the example of the standard', b64u(rfc) === 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN', b64u(rfc));
    // the owner's phone: opens what it gets
    const pair = await crypto.subtle.generateKey(EC, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16)), phone = { endpoint: 'https://web.push.apple.com/abc', p256dh: b64u(pub), auth: b64u(auth), name: 'iPhone' };
    const hk = async (salt, from, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', from, 'HKDF', false, ['deriveBits']), n * 8)), tx = s => new TextEncoder().encode(s);
    const unlock = async b => { const salt = b.slice(0, 16), from = b.slice(21, 86), both = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', from, EC, false, []) }, pair.privateKey, 256)), s = await hk(auth, both, Buffer.concat([tx('WebPush: info\0'), pub, from]), 32);
      const x = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await hk(salt, s, tx('Content-Encoding: nonce\0'), 12) }, await crypto.subtle.importKey('raw', await hk(salt, s, tx('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt']), b.slice(86))); return JSON.parse(new TextDecoder().decode(x.slice(0, -1))); };
    const said = async () => { await calm(); await new Promise(r => setTimeout(r, 60)); const l = await Promise.all(post.got.splice(0).map(async x => (await unlock(x.body)).id)); return l.join(); }, news = async () => { post.got.length = 0; await db.prepare("DELETE FROM settings WHERE key LIKE 'told-%'").run(); };
    await settings({ aiNeedsOk: true }); await signIn('waits 0'); ok('nobody listens: nothing is sent or written', post.got.length === 0 && await db.prepare("SELECT count(*) AS n FROM settings WHERE key LIKE 'told-%'").first('n') === 0);
    const { key: open } = (await api('GET', '/alerts')).data, put = b => api('POST', '/alerts', { ...phone, ...b });
    ok('only with the password', (await call('GET', '/control/api/alerts')).code === 'wrong_password' && (await call('POST', '/control/api/alerts', { body: phone })).code === 'wrong_password');
    const bad = await Promise.all([{ endpoint: 'https://evil.example/x' }, { endpoint: 'https://web.push.apple.com.evil.example/x' }, { endpoint: 'http://web.push.apple.com/x' }, { p256dh: 'x' }, { auth: '' }, { name: 5 }].map(put)); ok('messages go to the four browser makers only', bad.every(x => x.code === 'bad_value') && post.got.length === 0, bad.map(x => x.code));
    post.say = 500; ok('a device that cannot be reached is not kept', (await put()).code === 'not_told' && (await api('GET', '/alerts')).data.devices.length === 0); post.say = 201; post.got.length = 0;
    const id = (await put()).data.id, first = post.got[0], [head, claims, sig] = first.h.authorization.match(/t=([^,]+)/)[1].split('.'), c = JSON.parse(Buffer.from(claims, 'base64url'));
    const signed = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('raw', raw(open), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), raw(sig), tx(head + '.' + claims));
    ok('the first message comes at once, signed by this server', signed && c.aud === 'https://web.push.apple.com' && c.sub === 'https://petrosvertz.github.io' && c.exp > Date.now() / 1000 && c.exp < Date.now() / 1000 + 86400 && first.h.authorization.endsWith('k=' + open) && first.h['content-encoding'] === 'aes128gcm' && +first.h.ttl > 0, c);
    ok('… and the phone can read it', (await unlock(first.body)).title === 'This Device Is Ready' && !Buffer.from(first.body).includes('Ready')); await news();
    await signIn('waits 1', { name: 'Secret Name' }); await signIn('waits 2'); await calm(); await new Promise(r => setTimeout(r, 60)); const w = post.got[0] && await unlock(post.got[0].body); ok('somebody waits: told once an hour, without a name', post.got.length === 1 && w.id === 'wait' && w.go === 'people/waiting' && !JSON.stringify(w).includes('Secret'), w); await settings({ aiNeedsOk: false });
    // money and problems
    z = await Q('spender'); await news(); const t0 = (await room()).data.total.micros; await settings({ aiTotal: 1 }); await ask({}, z.t); await ask({}, z.t); ok('the budget of the month is used up: told once', await said() === 'month'); await settings({ aiTotal: 1e8, aiDayTotal: 1 }); await ask({}, z.t); ok('… of the day too', await said() === 'day');
    const cost = costOf('claude-haiku-5-5', claude.usage).micros; await settings({ aiDayTotal: 0, aiTotal: Math.floor((t0 + cost / 2) / .8) }); await ask({ max_tokens: 10 }, z.t); ok('most of it is used: told', await said() === 'near', [t0, cost]); await settings({ aiTotal: 1e8 });
    claude.fail = [400, 'Your credit balance is too low']; await ask({}, z.t); await ask({}, z.t); claude.fail = null; ok('the Claude credit is gone: told once', await said() === 'key');
    await db.prepare('ALTER TABLE active_days RENAME TO away').run(); await db.prepare('UPDATE users SET last_seen = 0').run(); ok('"last seen" cannot be written: the app opens all the same', (await call('GET', '/v1/me', { token: z.t })).status === 200); await settle(); await db.prepare('ALTER TABLE away RENAME TO active_days').run();
    await db.prepare('ALTER TABLE ai_month RENAME TO away').run(); const e5 = await call('GET', '/v1/me', { token: z.t }); await db.prepare('ALTER TABLE away RENAME TO ai_month').run(); ok('the server has a problem: told', e5.status === 500 && await said() === 'error', e5.data);
    await db.batch(['INSERT', 'UPDATE'].flatMap(w => ['settings', 'sessions'].map(x => db.prepare(`CREATE TRIGGER f_${x}_${w} BEFORE ${w} ON ${x} BEGIN SELECT RAISE(ABORT, 'Your account has exceeded D1''s free tier daily row write limit.'); END`)))); const late = [(await signIn('late 1')).code, (await signIn('late 2')).code]; await new Promise(r => setTimeout(r, 60)); await db.batch(['INSERT', 'UPDATE'].flatMap(w => ['settings', 'sessions'].map(x => db.prepare(`DROP TRIGGER f_${x}_${w}`)))); ok('the free day is used up: told once, although nothing can be saved', late.join() === 'day_used,day_used' && await said() === 'used', late);
    // devices come and go
    const two = await put({ endpoint: 'https://fcm.googleapis.com/fcm/send/lost', name: 'Android' }); await news(); post.got.push(0); await settings({ aiTotal: 1 }); await ask({}, z.t); await calm(); await new Promise(r => setTimeout(r, 60)); await settings({ aiTotal: 1e8 }); post.got.length = 0;
    const l = (await api('GET', '/alerts')).data; ok('a device that is gone is forgotten, the other one stays', two.status === 200 && l.devices.length === 1 && l.devices[0].id === id && l.devices[0].name === 'iPhone' && l.key === open && !JSON.stringify(l).includes('apple'), l);
    await api('DELETE', '/alerts/' + id); await news(); await settings({ aiTotal: 1 }); await ask({}, z.t); await settings({ aiTotal: 1e8 }); ok('stopped: no more messages', await said() === '' && (await api('GET', '/alerts')).data.devices.length === 0); await bye(z.t);
  }
  }
  o.data.total = (await room()).data.total;
  await call('POST', `/control/api/users/${friend}/signout`, { token: owner, body: {} }); ok('signed out everywhere', (await pull(B)).code === 'signed_out');
  await call('DELETE', '/control/api/users/' + friend, { token: owner });
  const gone = await room();
  await api('POST', '/signout-all', {}); ok('everybody signed out', (await call('GET', '/v1/me', { token: N })).code === 'signed_out');
  ok('account deleted from the control room; the month total stays right', !gone.data.users.some(u => u.id === friend) && gone.data.total.micros === o.data.total.micros);
} catch (e) { ok('the test ran to the end', false, String(e && e.stack)); }

// ---------- the brakes, on a second server with small ones ----------
const mf2 = engine({ ratelimits: Object.fromEntries(Object.entries({ BRAKE_DOOR: 6, BRAKE_SIGNIN: 4, BRAKE_ADDRESS: 30, BRAKE_PERSON: 8, BRAKE_COUNT: 3 }).map(([k, limit], i) => [k, { namespace_id: String(i + 1), simple: { limit, period: 60 } }])) });
try {
  const db = await mf2.getD1Database('DB'); await tables(db);
  const hit = async (m, p, ip, o = {}) => { const r = await mf2.dispatchFetch('https://api.test' + p, { method: m, headers: { 'cf-connecting-ip': ip, ...o.headers }, body: o.body && JSON.stringify(o.body) }); const j = await r.json().catch(() => null); return { status: r.status, code: j && j.error && j.error.code, data: j, wait: r.headers.get('retry-after') }; };
  const times = async (n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(await f(i)); return out; }, codes = l => l.map(x => x.code || x.status).join(), n = sql => db.prepare(sql).first('n');
  while (Date.now() % 60e3 > 50e3) await new Promise(r => setTimeout(r, 500));   // the brakes count per minute: not over the turn of one
  const guess = await times(9, () => hit('GET', '/control/api/overview', '1.1.1.1', { headers: { authorization: 'Bearer nope' } })); await new Promise(r => setTimeout(r, 200));
  ok('guessing the password is slowed down', codes(guess) === 'wrong_password,'.repeat(6) + 'slow_down,slow_down,slow_down' && guess[8].status === 429, codes(guess)); ok('… and cannot fill the database: three of nine written down', await n("SELECT sum(refused) AS n FROM traffic WHERE area = 'door'") === 3, await n("SELECT sum(refused) AS n FROM traffic WHERE area = 'door'"));
  { const v6 = await times(10, i => hit('GET', '/control/api/overview', '2a02:587:1:2::' + (i + 1), { headers: { authorization: 'Bearer wrong-' + i } })); ok('guessing from many addresses of one home connection is slowed down too', v6.some(r => r.code === 'slow_down') && (await hit('GET', '/v1/config', '2a02:587:1:3::1')).status === 200, v6.map(r => r.code)); }
  ok('another address is not slowed down by it', (await hit('GET', '/control/api/overview', '2.2.2.2', { headers: { authorization: 'Bearer a-long-control-password' } })).status === 200);
  const tries = await times(6, () => hit('POST', '/v1/auth/signin', '3.3.3.3', { body: { provider: 'google', idToken: 'a.b.c' } })); ok('sign-in tries are slowed down', codes(tries) === 'bad_token,bad_token,bad_token,bad_token,slow_down,slow_down', codes(tries));
  const tok = (await hit('POST', '/v1/auth/signin', '4.4.4.4', { body: { provider: 'google', idToken: await idToken('fast') } })).data.token, mine = await times(10, i => hit('POST', '/ai/v1/messages', '5.5.5.' + i, { headers: { 'x-api-key': tok }, body: { model: 'x', max_tokens: 1, messages: [] } }));
  ok('one person is slowed down from every address', mine.slice(0, 8).every(x => x.status === 400) && mine.slice(8).every(x => x.status === 429 && x.code === 'slow_down' && x.wait === '60'), codes(mine));
  const w0 = await n('SELECT sum(requests) AS n FROM traffic'); const flood = await times(34, () => hit('GET', '/v1/me', '6.6.6.6')); await new Promise(r => setTimeout(r, 200)); ok('strangers write nothing into the database', flood.slice(0, 30).every(x => x.code === 'signed_out') && flood[33].code === 'slow_down' && await n('SELECT sum(requests) AS n FROM traffic') === w0, codes(flood).slice(-60));
  ok('the safety page sees that the brakes are on', (await hit('GET', '/control/api/safety', '2.2.2.2', { headers: { authorization: 'Bearer a-long-control-password' } })).data.brakes === true);
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/([^:"])\/\/.*$/gm, '$1')); const { BRAKES } = await import('../src/brakes.js');
  ok('every brake is in the settings file of the real server', BRAKES.every(b => cfg.ratelimits.some(r => r.name === b && r.simple.limit > 0)) && new Set(cfg.ratelimits.map(r => r.namespace_id)).size === BRAKES.length, cfg.ratelimits);
} catch (e) { ok('the brakes test ran to the end', false, String(e && e.stack)); }
// ---------- a control room password with Greek letters ----------
const word = 'Το δωμάτιο ελέγχου μου 2026 %41', mf3 = engine({ bindings: { CONTROL_KEY: word + ' ', ALLOWED_ORIGINS: '' } });
try {
  await tables(await mf3.getD1Database('DB')); const door = async h => (await mf3.dispatchFetch('https://api.test/control/api/overview', { headers: { authorization: 'Bearer ' + h } })).status;
  ok('a password with Greek letters opens the control room', await door(encodeURIComponent(word)) === 200 && await door(encodeURIComponent(word.normalize('NFD'))) === 200); ok('… and nothing else does', await door(encodeURIComponent(word.slice(1))) === 401 && await door('%') === 401 && await door('') === 401);
} catch (e) { ok('the Greek password test ran to the end', false, String(e && e.stack)); }
// ---------- what server-deploy says before and after ----------
try {
  const good = { CLOUDFLARE_API_TOKEN: 'x', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CONTROL_KEY: 'a-long-control-password', ANTHROPIC_API_KEY: 'sk-ant-abc', GOOGLE_CLIENT_IDS: '123-abc.apps.googleusercontent.com' }, stops = o => before({ ...good, ...o }).stop;
  ok('deploy: right settings pass, missing ones may come later', stops({}).length === 0 && before(good).look.length === 0 && stops({ CONTROL_KEY: '', ANTHROPIC_API_KEY: '', GOOGLE_CLIENT_IDS: '' }).length === 0 && before({ ...good, CONTROL_KEY: '', ANTHROPIC_API_KEY: '', GOOGLE_CLIENT_IDS: '' }).look.length === 3);
  const wrong = [{ CLOUDFLARE_API_TOKEN: '' }, { CLOUDFLARE_ACCOUNT_ID: 'petros' }, { CONTROL_KEY: 'short' }, { ANTHROPIC_API_KEY: 'sk-proj-1' }, { GOOGLE_CLIENT_IDS: 'GOCSPX-abc' }, { GOOGLE_CLIENT_IDS: 'my-app' }].map(stops); ok('… and each mistake is said before anything goes online', wrong.every(x => x.length === 1) && /client secret/.test(wrong[4][0]) && !JSON.stringify(wrong).includes('GOCSPX-abc'), wrong);
  // what Google's page answers: straight on to signing in, or to its error page with the reason in it
  let google = 'https://accounts.google.com/v3/signin/identifier?x=1', asked = ''; const no = why => 'https://accounts.google.com/signin/oauth/error?authError=' + encodeURIComponent(Buffer.from('\x0a\x15' + why + '\x12 Bad').toString('base64'));
  const get = (url, o) => url.startsWith('https://accounts.google.com') ? (asked = url, Promise.resolve(new Response(null, { status: 302, headers: { location: google } }))) : new URL(url).pathname === '/control/' ? Promise.resolve(new Response('<title>Food Track Control Room</title>')) : mf.dispatchFetch(url, { method: o.method, headers: o.headers }), look = (pass, o) => after('https://api.test', pass, { get, wait: 1, tries: 2, ...o }), all = r => r.map(x => x[0]);
  const r1 = await look('a-long-control-password'); ok('deploy: afterwards the real server is asked', r1.length === 9 && all(r1).every(x => x === true), r1); const txt = report('https://x.workers.dev', r1); ok('… and the answer is in plain words, without the password', /Your Server Is Online/.test(txt) && txt.includes('https://x.workers.dev/control/') && !txt.includes('a-long-control'));
  const r2 = await look('another-long-password'); ok('… a password that does not fit is a problem', all(r2).at(-1) === false && /Something Is Wrong/.test(report('x', r2)), r2); const r3 = await look(''); ok('… one that is missing is not', all(r3).includes(null) && !all(r3).includes(false), r3);
  const q = new URL(asked).searchParams; ok('… Google is asked the way the app asks', q.get('redirect_uri') === APP && q.get('client_id') === 'web-id' && q.get('response_type') === 'id_token' && q.get('scope') === 'openid profile', asked);
  const daily = async g => { google = g; const r = await watch('https://api.test', { get, wait: 1 }); return { all: all(r), text: JSON.stringify(r) }; }, d1 = await daily(google), d2 = await daily(no('redirect_uri_mismatch')), d3 = await daily(no('invalid_client')), d4 = await daily('https://accounts.google.com/something/new');
  ok('the daily look: all well', d1.all.length === 6 && d1.all.every(x => x === true), d1); ok('… a wrong way back at Google is named, with the address that must stand there', d2.all.includes(false) && d2.text.includes(APP) && /step 5/.test(d2.text), d2); ok('… so is an id that Google does not know', d3.all.includes(false) && /Client ID/.test(d3.text), d3); ok('… and a page that changed is no alarm', !d4.all.includes(false) && d4.all.includes(null), d4);
  const dead = await watch('https://api.test', { get: async () => { throw new Error('no line'); }, wait: 1 }), full = await watch('https://api.test', { get: async () => Response.json({ error: { code: 'day_used' } }, { status: 503 }), wait: 1 }); ok('… a dead server is an alarm, a used-up free day is not', dead[0][0] === false && full[0][0] === null && /00:00/.test(full[0][2]), [dead, full]);
  // Cloudflare's own answers before anything is made
  const cf = (a, b) => doors(good, { get: async url => { const [status, body] = url.includes('subdomain') ? a : b; return Response.json(body, { status }); } }), name = [200, { result: { subdomain: 'x' } }], none = [404, { errors: [{ code: 10007 }] }], d = [200, { result: [] }], shut = [403, { errors: [{ code: 10000 }] }];
  const c = await Promise.all([cf(name, d), cf(none, d), cf(name, shut), cf(shut, d), cf(shut, shut)]); ok('deploy: the token and the name are tried first, and each mistake names its step', !c[0].length && /step 2/.test(c[1]) && /D1/.test(c[2]) && /step 3/.test(c[2]) && /step 3/.test(c[3]) && /step 7/.test(c[4]) && c.slice(1).every(x => x.length === 1), c);
  // connecting the app
  const conf = fs.readFileSync(path.join(dir, '../js/data/config.js'), 'utf8'), on = written(conf, 'https://a.b.workers.dev', { name: "Π. O'Neil", contact: 'hello@example.com' }), run = t => vm.runInNewContext(t.match(/const SERVER_URL = .*\n/)[0] + t.match(/const PRIVACY = .*\n/)[0] + ';[SERVER_URL, PRIVACY.name, PRIVACY.contact].join("|")');
  ok('connecting writes the address, the name and the contact, and nothing else', run(on) === 'https://a.b.workers.dev|Π. O’Neil|hello@example.com' && on.split('\n').filter((l, i) => l !== conf.split('\n')[i]).length === 2, run(on)); ok('… taking it off empties only the address', run(written(on, '')) === '|Π. O’Neil|hello@example.com');
  ok('… and what was typed wrong is said', [typed('food', 'P', 'a@b.gr'), typed('http://x.dev', 'P', 'a@b.gr'), typed('https://x.dev/control/', 'P', 'a@b.gr'), typed('https://x.dev', ' ', 'a@b.gr'), typed('https://x.dev', 'P', 'petros')].every(Boolean) && typed('https://x.dev', 'P', 'a@b.gr') === null && typed('https://x.dev/', 'P', 'https://x.gr/me') === null);
  const r4 = await look('x', { get: async () => { throw new Error('no line'); } }); ok('… and a server that does not answer is said', r4.length === 1 && r4[0][0] === false, r4);
  ok('the address comes from what the deploy tool wrote', addressIn('{"type":"wrangler-session"}\nnot json\n{"type":"deploy","targets":["https://food-track-api.some-name.workers.dev","schedule: 17 3 * * *"]}\n') === 'https://food-track-api.some-name.workers.dev' && addressIn('') === null);
} catch (e) { ok('the deploy test ran to the end', false, String(e && e.stack)); }
await Promise.all([mf.dispose(), mf2.dispose(), mf3.dispose()]);
console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
process.exit(fails ? 1 : 0);
