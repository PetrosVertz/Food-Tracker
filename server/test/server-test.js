// Server test: the real Worker in Cloudflare's own engine (workerd) with a real D1 database, on this computer. No account, no internet.
// Run:  cd server && npm ci && npm test
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { Miniflare, Response as MfResponse, convertV4MiniflareOptions } from 'miniflare';
import { NAMES, DAY_CHANGES } from '../src/sync.js';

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
const claude = { calls: 0, last: null, usage: { input_tokens: 1000, cache_read_input_tokens: 2000, cache_creation_input_tokens: 0, output_tokens: 500 }, fail: null };
async function fakeClaude(req) {
  claude.calls++; claude.last = { key: req.headers.get('x-api-key'), auth: req.headers.get('authorization'), body: await req.json() };
  if (claude.fail) return MfResponse.json({ type: 'error', error: { type: 'x', message: claude.fail[1] } }, { status: claude.fail[0], headers: { 'retry-after': '7' } });
  if (!claude.last.body.stream) return MfResponse.json({ content: [{ type: 'text', text: 'Γεια' }], stop_reason: 'end_turn', usage: claude.usage });
  const { output_tokens, ...input } = claude.usage, ev = d => `event: ${d.type}\ndata: ${JSON.stringify(d)}\n\n`;
  return new MfResponse(ev({ type: 'message_start', message: { usage: { ...input, output_tokens: 1 } } }) + ev({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'say "usage" ' } }) + ev({ type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens } }) + ev({ type: 'message_stop' }), { headers: { 'content-type': 'text/event-stream' } });
}
const src = f => ({ type: 'ESModule', path: path.join(dir, 'src', f) });
const mf = new Miniflare(convertV4MiniflareOptions({
  modulesRoot: path.join(dir, 'src'), modules: ['index.js', 'http.js', 'accounts.js', 'identity.js', 'sync.js', 'settings.js', 'ai.js', 'control.js'].map(src),
  compatibilityDate: '2026-12-01', d1Databases: ['DB'],
  bindings: { ALLOWED_ORIGINS: 'https://petrosvertz.github.io,capacitor://localhost,https://localhost', GOOGLE_CLIENT_IDS: 'web-id,ios-id', APPLE_CLIENT_IDS: 'app-id', ANTHROPIC_API_KEY: 'sk-real', CONTROL_KEY: 'a-long-control-password' },
  outboundService(req) {
    if (req.url.startsWith('https://api.anthropic.com/v1/models')) return req.headers.get('x-api-key') === 'sk-real' ? MfResponse.json({ data: [{ id: 'claude-haiku-5-5' }] }) : new MfResponse('no', { status: 401 });
    if (req.url === 'https://api.anthropic.com/v1/messages') return fakeClaude(req);
    keyCalls++;
    return ['https://www.googleapis.com/oauth2/v3/certs', 'https://appleid.apple.com/auth/keys'].includes(req.url) ? MfResponse.json({ keys: [jwk] }) : new MfResponse('no', { status: 404 });
  },
}));

try {
  const db = await mf.getD1Database('DB');
  for (const f of fs.readdirSync(path.join(dir, 'migrations')).sort()) {
    const sql = fs.readFileSync(path.join(dir, 'migrations', f), 'utf8').replace(/--.*$/gm, '');
    for (const st of sql.split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(st).run();
  }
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
  vm.runInContext(fs.readFileSync(path.join(dir, '../js/platform/store.js'), 'utf8') + '\n;this.names = Store.dataNames();', ctx);
  ok('the server accepts exactly the names the app marks as synced', [...ctx.names].sort().join() === [...NAMES].sort().join(), { app: [...ctx.names], server: [...NAMES] });

  // ---------- the app's own code (js/platform/server.js + ai-provider.js) talks to this server ----------
  {
    const kept = {}, read = f => fs.readFileSync(path.join(dir, '..', f), 'utf8');
    const app = { SERVER_URL: 'https://api.test', VERSION: '0.9.1', DEFAULT_MODEL: '', settings: { provider: 'gemini' }, S: { srv_ai_day_limit: 1, srv_full: 1, srv_offline: 1, srv_server: 1, srv_signed_out: 1 }, t: k => k, aiGate() {}, location: { hash: '' }, history: {}, Phone: { platform: () => 'web' },
      Store: { load: (k, fb) => kept[k] ?? fb, save: (k, v) => { kept[k] = JSON.parse(JSON.stringify(v)); return true; } }, fetchT: (url, o) => mf.dispatchFetch(url, { ...o, headers: { ...o.headers, origin: 'https://petrosvertz.github.io' } }),
      crypto, URL, URLSearchParams, AbortController, TextDecoder, setTimeout, clearTimeout, console };
    vm.createContext(app); vm.runInContext(read('js/platform/server.js') + '\n' + read('js/platform/ai-provider.js') + '\n;this.Server = Server; this.shared = SharedProvider;', app);
    await app.Server.signIn('google', await idToken('app-user', { nonce: 'n1' }), 'n1');
    ok('the app signs in, knows the name and how much AI is left', kept.account.name === 'Γιώργος' && kept.account.me.ai.day === 50 && kept.account.me.ai.on === true && !app.shared.ready(), kept.account);
    app.Server.useShared(); const chain = await app.shared.chain({ tier: 'default' }), ask = o => app.shared.generate({ prompt: 'one two', cacheFrom: 4, turns: [{ role: 'user', text: 'a' }, { role: 'coach', text: 'b' }], effort: 'low', task: 'coach-gym', timeoutMs: 5000, ...o }, chain[0]).catch(e => e);
    const one = await ask(); let live = ''; const two = await ask({ onText: x => { live = x; } });
    ok('the app asks the shared AI, whole and streamed', one.text === 'Γεια' && two.text === 'say "usage" ' && live === two.text && two.usage.output === 500, { one, two, m: one.message });
    ok('… counted under the right helper, with the app version', (await db.prepare("SELECT requests FROM ai_usage WHERE job = 'coach-gym'").first('requests')) === 2 && (await db.prepare("SELECT app FROM sessions WHERE app LIKE 'web/0.9.1%'").first('app')) !== null);
    ok('… and every model the app can pick has a price here', (await Promise.all((await app.shared.chain({ tier: 'advanced' })).map(m => app.shared.generate({ prompt: 'x', timeoutMs: 5000 }, m).then(() => true, e => e.message)))).every(x => x === true));
    await db.prepare('UPDATE users SET ai_used = 50 WHERE id = ?').bind(kept.account.id).run(); const no = await ask();
    ok('a limit reaches the person as their own text', no.kind === 'cap' && no.message === 'srv_ai_day_limit' && no.fatal === true, { k: no.kind, m: no.message });
    await app.Server.erase(); ok('delete account from the app: gone on both sides', !kept.account.token && app.settings.provider === 'gemini' && (await db.prepare('SELECT count(*) n FROM users').first('n')) === 0);
    await db.batch(['ai_usage', 'ai_days', 'ai_month', 'traffic', 'events', 'active_days'].map(x => db.prepare('DELETE FROM ' + x))); keyCalls = 0; claude.calls = 0;   // the parts below count from zero
  }

  // ---------- basics + web view origins ----------
  ok('health', (await call('GET', '/v1/health')).data?.ok === true);
  ok('unknown address = 404', (await call('GET', '/v1/constructor')).status === 404);
  for (const o of ['https://petrosvertz.github.io', 'capacitor://localhost', 'https://localhost']) {
    const r = await call('OPTIONS', '/v1/sync/push', { origin: o });
    ok('allowed from ' + o, r.status === 204 && r.headers.get('access-control-allow-origin') === o && /authorization/.test(r.headers.get('access-control-allow-headers')));
  }
  ok('another website is not allowed', !(await call('OPTIONS', '/v1/sync/push', { origin: 'https://evil.test' })).headers.get('access-control-allow-origin'));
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
  ok('refused: unknown provider', (await call('POST', '/v1/auth/signin', { body: { provider: 'toString', idToken: 'x' } })).code === 'provider_off');
  ok('Google keys are remembered, not fetched each time', keyCalls <= 2, keyCalls);
  const stored = JSON.stringify([(await db.prepare('SELECT * FROM users').all()).results, (await db.prepare('SELECT * FROM identities').all()).results, (await db.prepare('SELECT * FROM sessions').all()).results]);
  ok('the name is kept for the control room, the token is not', stored.includes('Γιώργος') && !stored.includes(a1.data.token));
  const A = a1.data.token, A2 = a2.data.token, friendIn = await signIn('friend'); let B = friendIn.data.token;
  ok('no token = signed out', (await pull(undefined)).code === 'signed_out' && (await pull('0'.repeat(64))).code === 'signed_out');

  // ---------- sync ----------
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
  const before = (await call('GET', '/v1/me', { token: A })).data.seq, good = { name: 'foods', key: 'g', at: T, value: 1 };
  for (const [k, c] of Object.entries({ 'phone-only data (settings)': { name: 'settings', key: '_', at: T, value: 1 }, 'no key': { ...good, key: '' }, 'no time': { ...good, at: undefined }, 'value and delete': { ...good, deleted: true }, 'neither': { name: 'foods', key: 'x', at: T }, 'not a record': null }))
    ok('refused: ' + k, (await push(A, [good, c])).code === 'bad_change');
  ok('refused: too many at once', (await push(A, Array(501).fill(good))).code === 'bad_changes');
  ok('refused: too big', (await push(A, [{ ...good, value: 'x'.repeat(600000) }])).status === 413);
  ok('refused: not JSON', (await call('POST', '/v1/sync/push', { token: A, body: '{' })).code === 'bad_json');
  ok('a refused push saved nothing', (await call('GET', '/v1/me', { token: A })).data.seq === before);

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

  // ---------- limits, sign-out, delete ----------
  await db.prepare('UPDATE users SET day_changes = ? WHERE id = (SELECT user_id FROM identities WHERE subject = ?)').bind(DAY_CHANGES, 'friend').run();
  ok('daily limit', (await push(B, [good])).code === 'daily_limit');
  await db.prepare('UPDATE users SET day = day - 1').run();
  ok('… starts again the next day', (await push(B, [good])).status === 200);
  const twins = await Promise.all([signIn('twin'), signIn('twin')]);
  ok('two first sign-ins at once = one account', twins.every(x => x.status === 200) && twins[0].data.user.id === twins[1].data.user.id, twins.map(x => x.data));
  const settings = v => call('PATCH', '/control/api/settings', { token: 'a-long-control-password', body: v });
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
  const owner = 'a-long-control-password', room = () => call('GET', '/control/api/overview', { token: owner });
  const friend = await db.prepare('SELECT user_id FROM identities WHERE subject = ?').bind('friend').first('user_id');
  const ask = (o = {}, token = B) => call('POST', '/ai/v1/messages', { headers: { 'x-api-key': token, 'anthropic-version': '2023-06-01' }, body: { model: 'claude-haiku-5-5', max_tokens: 4500, messages: [{ role: 'user', content: 'hi' }], ...o } });
  const settle = () => new Promise(r => setTimeout(r, 150));
  const set = v => call('PATCH', '/control/api/users/' + friend, { token: owner, body: v });
  const mine = async () => (await room()).data.users.find(u => u.id === friend);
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
  ok('day limit holds with 10 requests at once', rush.filter(x => x.status === 200).length === 3 && rush.filter(x => x.code === 'ai_day_limit').length === 7 && claude.calls === n + 3, rush.map(x => x.status));
  await set({ aiDay: null }); await settle();
  claude.fail = [529, 'Overloaded']; q = await ask(); ok('Claude is busy: the app hears it', q.status === 529 && q.headers.get('retry-after') === '7');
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
  ok('its totals add up', sum('micros') === o.data.total.micros && sum('requests') === o.data.total.requests && sum('failed') === 2, { usage: o.data.usage, total: o.data.total });
  const one = await call('GET', '/control/api/users/' + friend, { token: owner });
  ok('one person: use and amount saved', one.data.usage.length === 2 && one.data.active.length === 1 && one.data.devices.length > 0 && one.data.devices.every(d => /^[0-9a-f]{16}$/.test(d.id)) && one.data.records === 1208, one.data);
  for (const bad of [{ aiDay: -1 }, { aiDay: 1.5 }, { aiDay: '5' }, { id: 'x' }, {}, { name: '' }]) ok('refused change: ' + JSON.stringify(bad), (await set(bad)).code === 'bad_value');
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
  let jobs = [...new Set((await room()).data.usage.map(x => x.job))].sort().join();
  ok('AI use per helper, only names from the list', jobs === 'coach-gym,other', jobs);
  ok('requests stopped by a limit are counted apart', (await room()).data.usage.reduce((a, x) => a + x.refused, 0) === 11);
  ok('active people per day', (await room()).data.active.reduce((a, x) => a + x.n, 0) >= 1, (await room()).data.active);
  // the stronger model gives way
  await settings({ smart: false }); await ask({ model: 'claude-sonnet-5-5' }); ok('smart models off: the fast one answers', claude.last.body.model === 'claude-haiku-5-5'); await settings({ smart: true });
  await ask({ model: 'claude-sonnet-5-5' }); ok('… and on again', claude.last.body.model === 'claude-sonnet-5-5'); await settle();
  await settings({ aiTotal: Math.ceil((await room()).data.total.micros / 0.85) }); await ask({ model: 'claude-sonnet-5-5' }); ok('budget saver: from 80% on, the fast one answers', claude.last.body.model === 'claude-haiku-5-5'); await settings({ saverAt: 0 });
  await ask({ model: 'claude-sonnet-5-5' }); ok('… unless it is switched off', claude.last.body.model === 'claude-sonnet-5-5'); await settings({ saverAt: 80, aiTotal: 5e6 }); await settle();
  // pause, extra, notes
  await settings({ pausedUntil: Date.now() + 6e4 }); ok('AI paused for a while', (await ask()).code === 'ai_paused' && (await room()).data.aiIsOn === false); await settings({ pausedUntil: Date.now() - 1 }); ok('… comes back by itself', (await ask()).status === 200); await settle();
  await set({ aiDay: 1 }); ok('day used up', (await ask()).code === 'ai_day_limit'); await api('POST', `/users/${friend}/extra`, { today: true }); ok('a fresh day', (await ask()).status === 200); await set({ aiDay: null }); await settle();
  await set({ aiMonth: 1 }); await api('POST', `/users/${friend}/extra`, { bonus: 250000 }); await api('POST', `/users/${friend}/extra`, { bonus: 250000 }); ok('more money for this month, added up', (await mine()).limits.month === 500001 && (await ask()).status === 200, (await mine()).limits);
  await db.prepare("UPDATE users SET ai_bonus_month = '2020-01'").run(); ok('… is gone next month', (await mine()).limits.month === 1); await set({ aiMonth: null });
  await set({ memo: 'my cousin' }); ok('a note about a person', (await mine()).memo === 'my cousin');
  for (const bad of [{ bonus: -1 }, { bonus: 1.5 }, { today: false }, {}]) ok('refused extra: ' + JSON.stringify(bad), (await api('POST', `/users/${friend}/extra`, bad)).code === 'bad_value');
  // new people wait for an OK
  await settings({ aiNeedsOk: true }); const nw = await signIn('newbie'), N = nw.data.token; await settings({ aiNeedsOk: false });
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
  const cf = await call('GET', '/v1/config', { origin: 'https://petrosvertz.github.io' }); ok('public address: the website\'s Google id, nothing secret', cf.data.google === 'web-id' && cf.data.ai === true && Object.keys(cf.data).length === 2 && !!cf.headers.get('access-control-allow-origin'), cf.data);
  // the demo (public/control/demo.js) must look like the real thing: same fields everywhere
  const { api: fake } = await import('../public/control/demo.js'), shape = x => Array.isArray(x) ? [x.length ? shape(x[0]) : null] : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, shape(x[k])])) : 0;
  const differs = (a, b, at = '') => a === null || b === null ? [] : typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) ? [at] : typeof a !== 'object' ? [] : Array.isArray(a) ? differs(a[0], b[0], at + '[]') : [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => k in a && k in b ? differs(a[k], b[k], at + '.' + k) : [at + '.' + k]);
  const fakeId = (await fake('GET', '/overview?days=30')).users[0].id, pairs = [['/overview?days=30'], ['/traffic'], ['/events?kind=person'], ['/users/' + friend, '/users/' + fakeId]];
  const off = []; for (const [real, made] of pairs) off.push(...differs(shape((await api('GET', real)).data), shape(await fake('GET', made || real))));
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
  o.data.total = (await room()).data.total;
  await call('POST', `/control/api/users/${friend}/signout`, { token: owner, body: {} }); ok('signed out everywhere', (await pull(B)).code === 'signed_out');
  await call('DELETE', '/control/api/users/' + friend, { token: owner });
  const gone = await room();
  await api('POST', '/signout-all', {}); ok('everybody signed out', (await call('GET', '/v1/me', { token: N })).code === 'signed_out');
  ok('account deleted from the control room; the month total stays right', !gone.data.users.some(u => u.id === friend) && gone.data.total.micros === o.data.total.micros);
} catch (e) { ok('the test ran to the end', false, String(e && e.stack)); }
await mf.dispose();
console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
process.exit(fails ? 1 : 0);
