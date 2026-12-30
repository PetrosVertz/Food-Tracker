// Used by server-deploy (GitHub › Actions): looks at the settings before anything goes online, then at the real server, and writes in plain
// words what works and what is still missing. It never prints a key or a password.
// Run:  node tools/deploy-check.mjs before   ·   node tools/deploy-check.mjs after <the file wrangler wrote>
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

/** → { stop: [what must be put right first], look: [what may stay as it is for now] } */
export function before(env) {
  const v = k => String(env[k] || '').trim(), stop = [], look = [], ids = v('GOOGLE_CLIENT_IDS').split(',').map(x => x.trim()).filter(Boolean);
  if (!v('CLOUDFLARE_API_TOKEN')) stop.push('The secret CLOUDFLARE_API_TOKEN is missing (step 4).');
  if (!v('CLOUDFLARE_ACCOUNT_ID')) stop.push('The secret CLOUDFLARE_ACCOUNT_ID is missing (step 4).');
  else if (!/^[0-9a-f]{32}$/i.test(v('CLOUDFLARE_ACCOUNT_ID'))) stop.push('CLOUDFLARE_ACCOUNT_ID does not look like an Account ID: 32 letters and numbers, from the Workers & Pages page (step 3).');
  if (!v('CONTROL_KEY')) look.push('CONTROL_KEY is not set: the control room stays shut until it has a password.');
  else if (v('CONTROL_KEY').normalize('NFC').length < 20) stop.push('CONTROL_KEY is too short. Take 20 letters or more, a whole sentence is good (step 4).');
  if (!v('ANTHROPIC_API_KEY')) look.push('ANTHROPIC_API_KEY is not set: there is no shared AI yet.');
  else if (!/^sk-ant-\S+$/.test(v('ANTHROPIC_API_KEY'))) stop.push('ANTHROPIC_API_KEY does not look like a Claude key: it begins with sk-ant- and has no spaces.');
  if (ids.some(x => x.startsWith('GOCSPX-'))) stop.push('GOOGLE_CLIENT_IDS holds the client secret, and variables are not secret. Take it out, make a new secret at Google, and put the Client ID there (step 7).');
  else if (ids.some(x => !/^[\w-]+\.apps\.googleusercontent\.com$/.test(x))) stop.push('GOOGLE_CLIENT_IDS does not look like a Client ID: it ends with .apps.googleusercontent.com (step 7).');
  if (!ids.length) look.push('GOOGLE_CLIENT_IDS is not set: nobody can sign in yet (steps 6 to 8).');
  return { stop, look };
}

/** asks the server that has just gone online. → [[works: true / false / null = not set up, what, in words]] */
export async function after(address, password, { get = fetch, wait = 5000, tries = 12 } = {}) {
  const ask = async (path, o = {}) => { try { const r = await get(address + path, { signal: AbortSignal.timeout(15000), ...o }), text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: r.status, text, j }; } catch { return { status: 0, text: '', j: null }; } };
  // a new address and a new password need a moment until they are known everywhere
  const until = async (path, o, good) => { let r; for (let i = 0; i < tries; i++) { r = await ask(path, o); if (good(r)) break; if (i < tries - 1) await new Promise(x => setTimeout(x, wait)); } return r; };
  const out = [], add = (...x) => out.push(x), door = { headers: { authorization: 'Bearer ' + encodeURIComponent(password || '') } };
  const h = await until('/v1/health', {}, r => r.j && r.j.ok === true); if (!(h.j && h.j.ok)) { add(false, 'The server', `does not answer as it should (${h.status || 'no connection'}). Run server-deploy once more in a few minutes.`); return out; }
  add(true, 'The server and its database', 'answer');
  const c = (await ask('/v1/config')).j || {}; add(c.google ? true : null, 'Sign In With Google', c.google ? 'is set up' : 'is not set up yet: steps 6 to 8');
  const page = await ask('/control/'); add(page.status === 200 && /Control Room/.test(page.text), 'The control room\'s page', page.status === 200 ? 'opens' : `does not open (${page.status})`);
  if (!password) { add(null, 'The control room\'s password', 'is not set yet: CONTROL_KEY, step 4'); add(c.ai ? true : null, 'The shared AI', c.ai ? 'has its key' : 'has no key yet: ANTHROPIC_API_KEY, step 4'); return out; }
  const stranger = await ask('/control/api/overview', { headers: { authorization: 'Bearer not-the-password' } }); add([401, 503].includes(stranger.status), 'Without the password', [401, 503].includes(stranger.status) ? 'nobody gets in' : `the control room answers ${stranger.status}: switch the server off at Cloudflare and tell Claude`);
  const k = await until('/control/api/check', { method: 'POST', ...door }, r => r.status === 200); if (k.status !== 200) { add(false, 'Your password', `does not open the control room (${k.status || 'no connection'})`); return out; }
  add(true, 'Your password', 'opens the control room'); const claude = (k.j.checks || []).find(x => x.id === 'claude') || {};
  add(claude.ok ? true : claude.said === 'off' ? null : false, 'The shared AI', claude.ok ? 'works: Claude accepts the key' : claude.said === 'off' ? 'has no key yet: ANTHROPIC_API_KEY, step 4' : `does not work: Claude says "${claude.said}"`);
  return out;
}
export const addressIn = text => { const m = text.split('\n').map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(e => e && e.type === 'deploy').flatMap(e => e.targets || []).join(' ').match(/[\w-]+(?:\.[\w-]+)*\.workers\.dev/); return m ? 'https://' + m[0] : null; };

export const report = (address, rows) => [rows.some(r => r[0] === false) ? '# The Server Is Online, but Something Is Wrong' : '# Your Server Is Online', '', `- Its address: ${address}`, `- Your control room: ${address}/control/`, '',
  '| | What | |', '|---|---|---|', ...rows.map(([ok, what, text]) => `| ${ok ? 'Works' : ok === null ? 'Still to do' : '**Problem**'} | ${what} | ${text.replace(/\|/g, '/')} |`), '', 'The steps are in `server/README.md`.', ''].join('\n');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tell = text => { console.log(text); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); };
  if (process.argv[2] === 'before') {
    const { stop, look } = before(process.env); for (const x of look) console.log('::notice::' + x); for (const x of stop) console.log('::error::' + x);
    if (stop.length) { tell(['# Not Online Yet', '', 'Nothing was changed. Put this right first, then run server-deploy again:', '', ...stop.map(x => '- ' + x), ''].join('\n')); process.exit(1); }
  } else {
    const address = addressIn(fs.existsSync(process.argv[3] || '') ? fs.readFileSync(process.argv[3], 'utf8') : '');
    if (!address) { tell('# The Server Is Online\n\nIts address could not be read here. It is at dash.cloudflare.com › Workers & Pages › food-track-api.'); process.exit(0); }
    const rows = await after(address, (process.env.CONTROL_KEY || '').trim()); tell(report(address, rows)); process.exit(rows.some(r => r[0] === false) ? 1 : 0);
  }
}
