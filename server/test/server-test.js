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
const src = f => ({ type: 'ESModule', path: path.join(dir, 'src', f) });
const mf = new Miniflare(convertV4MiniflareOptions({
  modulesRoot: path.join(dir, 'src'), modules: ['index.js', 'http.js', 'accounts.js', 'identity.js', 'sync.js'].map(src),
  compatibilityDate: '2026-12-01', d1Databases: ['DB'],
  bindings: { ALLOWED_ORIGINS: 'https://petrosvertz.github.io,capacitor://localhost,https://localhost', GOOGLE_CLIENT_IDS: 'web-id,ios-id', APPLE_CLIENT_IDS: 'app-id', MAX_USERS: '4' },
  outboundService(req) {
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
  const call = async (method, url, { token, body, origin } = {}) => {
    const r = await mf.dispatchFetch('https://api.test' + url, { method, headers: { ...(token && { authorization: 'Bearer ' + token }), ...(origin && { origin }) }, ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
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
  ok('no name and no usable token in the database', !stored.includes('Γιώργος') && !stored.includes(a1.data.token));
  const A = a1.data.token, A2 = a2.data.token, B = (await signIn('friend')).data.token;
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
  ok('no more accounts than the limit', (await signIn('fifth')).code === 'full' && (await signIn('petros')).status === 200);
  await db.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = ?').bind(Date.now() + 864e5, a1.data.user.id).run();
  await pull(A, 0, 3);
  ok('using the app keeps you signed in', (await db.prepare('SELECT max(expires_at) AS m FROM sessions WHERE user_id = ?').bind(a1.data.user.id).first('m')) > Date.now() + 170 * 864e5);
  await call('POST', '/v1/auth/signout', { token: A2 });
  ok('sign-out ends that device only', (await pull(A2, 0, 3)).code === 'signed_out' && (await pull(A, 0, 3)).status === 200);
  ok('delete my account', (await call('DELETE', '/v1/me', { token: A })).status === 200 && (await pull(A, 0, 3)).code === 'signed_out');
  const left = await Promise.all(['records', 'sessions', 'identities'].map(t => db.prepare(`SELECT count(*) AS n FROM ${t} WHERE user_id = ?`).bind(a1.data.user.id).first('n')));
  ok('… leaves nothing behind, and others keep theirs', left.join() === '0,0,0' && (await pull(B)).data.changes.length > 0, left);
} catch (e) { ok('the test ran to the end', false, String(e && e.stack)); }
await mf.dispose();
console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
process.exit(fails ? 1 : 0);
