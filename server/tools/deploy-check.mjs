// Used by server-deploy (GitHub › Actions): looks at the settings before anything goes online, then at the real server, and writes in plain
// words what works and what is still missing. server-watch asks the same every day. It never prints a key or a password.
// Run:  node tools/deploy-check.mjs before   ·   node tools/deploy-check.mjs after <the file wrangler wrote>   ·   node tools/deploy-check.mjs watch [address]
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

/** → { stop: [what must be put right first], look: [what may stay as it is for now] } */
export function before(env) {
  const v = k => String(env[k] || '').trim(), stop = [], look = [], ids = v('GOOGLE_CLIENT_IDS').split(',').map(x => x.trim()).filter(Boolean);
  if (!v('CLOUDFLARE_API_TOKEN')) stop.push('The secret CLOUDFLARE_API_TOKEN is missing (step 7).');
  if (!v('CLOUDFLARE_ACCOUNT_ID')) stop.push('The secret CLOUDFLARE_ACCOUNT_ID is missing (step 7).');
  else if (!/^[0-9a-f]{32}$/i.test(v('CLOUDFLARE_ACCOUNT_ID'))) stop.push('CLOUDFLARE_ACCOUNT_ID does not look like an Account ID: 32 letters and numbers, from the Workers & Pages page (step 3).');
  if (!v('CONTROL_KEY')) look.push('CONTROL_KEY is not set: the control room stays shut until it has a password.');
  else if (v('CONTROL_KEY').normalize('NFC').length < 20) stop.push('CONTROL_KEY is too short. Take 20 letters or more, a whole sentence is good (step 7).');
  if (!v('ANTHROPIC_API_KEY')) look.push('ANTHROPIC_API_KEY is not set: there is no shared AI yet.');
  else if (!/^sk-ant-\S+$/.test(v('ANTHROPIC_API_KEY'))) stop.push('ANTHROPIC_API_KEY does not look like a Claude key: it begins with sk-ant- and has no spaces.');
  if (ids.some(x => x.startsWith('GOCSPX-'))) stop.push('GOOGLE_CLIENT_IDS holds the client secret, and variables are not secret. Take it out, make a new secret at Google, and put the Client ID there (steps 5 and 7).');
  else if (ids.some(x => !/^[\w-]+\.apps\.googleusercontent\.com$/.test(x))) stop.push('GOOGLE_CLIENT_IDS does not look like a Client ID: it ends with .apps.googleusercontent.com (step 5).');
  if (!ids.length) look.push('GOOGLE_CLIENT_IDS is not set: nobody can sign in yet (steps 4, 5 and 7).');
  return { stop, look };
}

/** asks Cloudflare whether the token fits and the address has a name, before anything is made. → what must be put right first */
export async function doors(env, { get = fetch } = {}) {
  const base = (env.CLOUDFLARE_API_BASE_URL || 'https://api.cloudflare.com/client/v4') + '/accounts/' + String(env.CLOUDFLARE_ACCOUNT_ID).trim(), headers = { authorization: 'Bearer ' + String(env.CLOUDFLARE_API_TOKEN).trim() };
  const ask = async path => { try { const r = await get(base + path, { headers, signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => ({})); return { status: r.status, codes: (j.errors || []).map(e => e.code), result: j.result }; } catch { return { status: 0, codes: [] }; } };
  const [name, d1] = await Promise.all([ask('/workers/subdomain'), ask('/d1/database?per_page=1')]), shut = r => [400, 401, 403].includes(r.status);
  if (!name.status || !d1.status) return ['Cloudflare did not answer. Run server-deploy again in a few minutes.'];
  if (shut(name) && shut(d1)) return ['Cloudflare does not accept CLOUDFLARE_API_TOKEN for this account. Make the token again (step 3) and copy it whole into the secret (step 7). Under Account Resources it must name the account whose ID is in CLOUDFLARE_ACCOUNT_ID.'];
  const stop = []; if (shut(d1)) stop.push('CLOUDFLARE_API_TOKEN may not make a database: add the permission Account · D1 · Edit to it (step 3).'); if (shut(name)) stop.push('CLOUDFLARE_API_TOKEN may not put a server online: make it from the template Edit Cloudflare Workers (step 3).');
  if (name.status === 404 || (name.status === 200 && !(name.result && name.result.subdomain))) stop.push('Your address has no name yet: open Workers & Pages at dash.cloudflare.com once and pick one (step 2).');
  return stop;
}

/** where the app lives. Google sends people back there after signing in, so it must stand there letter by letter (step 5) */
export const APP = 'https://petrosvertz.github.io/Food-Tracker/';
const asker = get => async (path, o = {}) => { try { const r = await get(path, { signal: AbortSignal.timeout(15000), ...o }), text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, text, j, h: r.headers }; } catch { return { status: 0, text: '', j: null, h: new Headers() }; } };

/** does Google know the client id and the way back to the app? Asked the way a phone does, without signing in. Only a clear no is a problem: Google's pages may change */
async function google(client, ask) {
  const r = await ask('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: client, redirect_uri: APP, response_type: 'id_token', scope: 'openid profile', state: 'check', nonce: 'check' }), { redirect: 'manual' });
  const to = r.h.get('location') || '', said = /oauth\/error/.test(to) ? Buffer.from(decodeURIComponent((to.match(/authError=([^&]+)/) || [])[1] || ''), 'base64').toString('latin1') : '';
  if (/redirect_uri_mismatch/.test(said)) return [false, 'Google\'s way back to the app', `is not right: the Authorised redirect URI must be exactly ${APP} (step 5)`];
  if (/invalid_client|deleted_client|unauthorized_client/.test(said)) return [false, 'Google\'s sign-in page', 'does not know this Client ID: copy it again (steps 5 and 7)'];
  return /\/signin\//.test(to) && !/error/.test(to) ? [true, 'Google\'s sign-in page', 'knows the app and the way back to it'] : [null, 'Google\'s sign-in page', 'could not be looked at from here: try signing in on your phone'];
}

/** what anybody can see from outside, without a password. → rows as in after() */
export async function outside(address, { get = fetch } = {}) {
  const ask = asker(get), site = new URL(APP).origin, [c, me, page] = await Promise.all([ask(address + '/v1/config', { headers: { origin: site } }), ask(address + '/v1/me'), ask(address + '/control/')]), rows = [];
  rows.push([c.h.get('access-control-allow-origin') === site, 'The app\'s website', c.h.get('access-control-allow-origin') === site ? 'may talk to the server' : 'may not talk to the server: ALLOWED_ORIGINS in wrangler.jsonc']);
  rows.push([me.status === 401, 'Without signing in', me.status === 401 ? 'nobody sees any data' : `the server answers ${me.status}: switch it off at Cloudflare and tell Claude`]);
  const id = c.j && c.j.google; rows.push([id ? true : null, 'Sign In With Google', id ? 'is set up' : 'is not set up yet: steps 4, 5 and 7']); if (id) rows.push(await google(id, ask));
  rows.push([page.status === 200 && /Control Room/.test(page.text), 'The control room\'s page', page.status === 200 ? 'opens' : `does not open (${page.status})`]);
  return rows;
}

/** the daily look (.github/workflows/server-watch.yml) */
export async function watch(address, { get = fetch, wait = 20000, tries = 3 } = {}) {
  const ask = asker(get); let h; for (let i = 0; i < tries; i++) { h = await ask(address + '/v1/health'); if (h.j && h.j.ok) break; if (i < tries - 1) await new Promise(x => setTimeout(x, wait)); }
  if (h.j && h.j.ok) return [[true, 'The server and its database', 'answer'], ...await outside(address, { get })];
  const used = h.j && h.j.error && h.j.error.code === 'day_used';
  return [[used ? null : false, 'The server', used ? 'has used up its free day. It goes on at 00:00 UTC; the app works on the phones meanwhile' : `does not answer (${h.status || 'no connection'}). The app goes on working on the phones. Look at dash.cloudflare.com, or tell Claude`]];
}

/** asks the server that has just gone online. → [[works: true / false / null = not set up, what, in words]] */
export async function after(address, password, { get = fetch, wait = 5000, tries = 12 } = {}) {
  const far = asker(get), ask = (path, o) => far(address + path, o);
  // a new address and a new password need a moment until they are known everywhere
  const until = async (path, o, good) => { let r; for (let i = 0; i < tries; i++) { r = await ask(path, o); if (good(r)) break; if (i < tries - 1) await new Promise(x => setTimeout(x, wait)); } return r; };
  const out = [], add = (...x) => out.push(x), door = { headers: { authorization: 'Bearer ' + encodeURIComponent(password || '') } };
  const h = await until('/v1/health', {}, r => r.j && r.j.ok === true); if (!(h.j && h.j.ok)) { add(false, 'The server', `does not answer as it should (${h.status || 'no connection'}). Run server-deploy once more in a few minutes.`); return out; }
  add(true, 'The server and its database', 'answer');
  out.push(...await outside(address, { get })); const c = (await ask('/v1/config')).j || {};
  if (!password) { add(null, 'The control room\'s password', 'is not set yet: CONTROL_KEY, step 7'); add(c.ai ? true : null, 'The shared AI', c.ai ? 'has its key' : 'has no key yet: ANTHROPIC_API_KEY, steps 6 and 7'); return out; }
  const stranger = await ask('/control/api/overview', { headers: { authorization: 'Bearer not-the-password' } }); add([401, 503].includes(stranger.status), 'Without the password', [401, 503].includes(stranger.status) ? 'nobody gets in' : `the control room answers ${stranger.status}: switch the server off at Cloudflare and tell Claude`);
  const k = await until('/control/api/check', { method: 'POST', ...door }, r => r.status === 200); if (k.status !== 200) { add(false, 'Your password', `does not open the control room (${k.status || 'no connection'})`); return out; }
  add(true, 'Your password', 'opens the control room'); const claude = (k.j.checks || []).find(x => x.id === 'claude') || {};
  add(claude.ok ? true : claude.said === 'off' ? null : false, 'The shared AI', claude.ok ? 'works: Claude accepts the key' : claude.said === 'off' ? 'has no key yet: ANTHROPIC_API_KEY, steps 6 and 7' : `does not work: Claude says "${claude.said}"`);
  return out;
}
export const addressIn = text => { const m = text.split('\n').map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(e => e && e.type === 'deploy').flatMap(e => e.targets || []).join(' ').match(/[\w-]+(?:\.[\w-]+)*\.workers\.dev/); return m ? 'https://' + m[0] : null; };

export const report = (address, rows) => [rows.some(r => r[0] === false) ? '# The Server Is Online, but Something Is Wrong' : '# Your Server Is Online', '', `- Its address: ${address}`, `- Your control room: ${address}/control/`, '',
  '| | What | |', '|---|---|---|', ...rows.map(([ok, what, text]) => `| ${ok ? 'Works' : ok === null ? 'Still to do' : '**Problem**'} | ${what} | ${text.replace(/\|/g, '/')} |`), '', 'The steps are in `server/README.md`.', ''].join('\n');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tell = text => { console.log(text); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); };
  if (process.argv[2] === 'watch') {
    const text = fs.readFileSync(new URL('../../js/data/config.js', import.meta.url), 'utf8'), at = process.argv[3] || (text.match(/const SERVER_URL = '([^']*)'/) || [])[1];
    if (!at) { tell('The app has no server yet (SERVER_URL in js/data/config.js is empty), so there is nothing to look at.'); process.exit(0); }
    const rows = await watch(at.replace(/\/+$/, '')); tell(report(at, rows).replace('# Your Server Is Online', '# All Is Well').replace('# The Server Is Online, but Something Is Wrong', '# Something Is Wrong')); process.exit(rows.some(r => r[0] === false) ? 1 : 0);
  } else if (process.argv[2] === 'before') {
    const { stop, look } = before(process.env); if (!stop.length) stop.push(...await doors(process.env)); for (const x of look) console.log('::notice::' + x); for (const x of stop) console.log('::error::' + x);
    if (stop.length) { tell(['# Not Online Yet', '', 'Nothing was changed. Put this right first, then run server-deploy again:', '', ...stop.map(x => '- ' + x), ''].join('\n')); process.exit(1); }
  } else {
    const address = addressIn(fs.existsSync(process.argv[3] || '') ? fs.readFileSync(process.argv[3], 'utf8') : '');
    if (!address) { tell('# The Server Is Online\n\nIts address could not be read here. It is at dash.cloudflare.com › Workers & Pages › food-track-api.'); process.exit(0); }
    const rows = await after(address, (process.env.CONTROL_KEY || '').trim()); tell(report(address, rows)); process.exit(rows.some(r => r[0] === false) ? 1 : 0);
  }
}
