// The dress rehearsal of server-deploy: the very script GitHub runs (.github/workflows/server-deploy.yml), with the real wrangler, against a pretend
// Cloudflare on this computer. The pretend one keeps a real SQLite database, so the tables are really made. No account, no internet, nothing goes online.
// Run:  cd server && npm ci && node test/deploy-test.mjs   (--loud: every request and wrangler's own words)
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
process.removeAllListeners('warning');   // node says that its SQLite is young
const { DatabaseSync } = await import('node:sqlite');
import { fileURLToPath } from 'node:url';
import { addressIn } from '../tools/deploy-check.mjs';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), loud = process.argv.includes('--loud'), ACC = 'a'.repeat(32), TOKEN = 'pretend-token', GID = '1-x.apps.googleusercontent.com';
let fails = 0; const ok = (name, good, got) => { if (good) console.log('ok    ' + name); else { fails++; console.log('FAIL  ' + name + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 1500))); } };

// ---------- the pretend Cloudflare ----------
function cloudflare() {
  const c = { calls: [], dbs: [], sql: null, worker: null, secrets: {}, crons: null, subdomain: 'petros', open: false, noD1: false, odd: [], versions: [], deployments: [], back: null, onBack() {} };
  const live = v => { c.deployments.push({ id: 'd' + (c.deployments.length + 1), created_on: new Date(1.8e12 + c.deployments.length * 1000).toISOString(), author_email: 'x', source: 'wrangler', strategy: 'percentage', versions: [{ version_id: v, percentage: 100 }] }); return c.deployments.at(-1); };
  const srv = http.createServer(async (q, r) => {
    const parts = []; for await (const x of q) parts.push(x); const body = Buffer.concat(parts), url = new URL(q.url, 'http://x'), p = url.pathname.replace(`/accounts/${ACC}`, ''), at = q.method + ' ' + p; c.calls.push(at); if (loud) console.log('  >', at, body.length);
    const say = (result, status = 200, errors = []) => { r.writeHead(status, { 'content-type': 'application/json' }); r.end(JSON.stringify({ success: !errors.length, errors, messages: [], result, result_info: { page: 1, per_page: 100, count: Array.isArray(result) ? result.length : 1, total_count: Array.isArray(result) ? result.length : 1 } })); };
    if (q.headers.authorization !== 'Bearer ' + TOKEN) return say(null, 403, [{ code: 9109, message: 'Invalid access token' }]);
    const json = () => JSON.parse(body.toString() || '{}'), S = '/workers/scripts/food-track-api';
    if (p.startsWith('/d1/') && c.noD1) return say(null, 403, [{ code: 10000, message: 'Authentication error' }]);
    if (at === 'GET /d1/database') return say(url.searchParams.get('page') > 1 ? [] : c.dbs);
    if (at === 'POST /d1/database') { const d = { uuid: '11111111-2222-4333-8444-555555555555', version: 'production', ...json() }; c.dbs.push(d); c.sql = new DatabaseSync(':memory:'); return say(d); }
    if (/^GET \/d1\/database\/[^/]+$/.test(at)) { const d = c.dbs.find(x => p.endsWith(x.uuid) || p.endsWith(x.name)); return d ? say(d) : say(null, 404, [{ code: 7404, message: 'not found' }]); }
    if (/^POST \/d1\/database\/[^/]+\/query$/.test(at)) { const b = json(); try {
      const out = (Array.isArray(b.batch) ? b.batch : [b]).flatMap(x => { const list = x.sql.replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean); return list.map(s => { const st = c.sql.prepare(s), res = /^(select|pragma|with)|returning/i.test(s) ? st.all(...(x.params || [])) : (st.run(...(x.params || [])), []); return { success: true, results: res, meta: { duration: 1, changes: 0, rows_read: 0, rows_written: 0, size_after: 1, changed_db: true, last_row_id: 0 } }; }); }); return say(out); }
      catch (e) { return say(null, 400, [{ code: 7500, message: e.message }]); } }
    if (at === 'GET /workers/subdomain') return c.subdomain ? say({ subdomain: c.subdomain }) : say(null, 404, [{ code: 10007, message: 'This account does not have a workers.dev subdomain.' }]);
    if (at.startsWith('GET /workers/services/') || at === 'GET ' + S) return c.worker ? say({ id: 'food-track-api', default_environment: { environment: 'production', script: { last_deployed_from: 'wrangler' } } }) : say(null, 404, [{ code: 10090, message: 'This Worker does not exist on your account.' }]);
    if (at === 'POST ' + S + '/assets-upload-session') { c.assets = Object.keys(json().manifest); return say({ jwt: 'done', buckets: [] }, 200); }
    if (at === 'PUT ' + S || at === 'POST ' + S + '/versions') { const form = await new Response(body, { headers: { 'content-type': q.headers['content-type'] } }).formData(); c.worker = { meta: JSON.parse(await (form.get('metadata').text ? form.get('metadata').text() : form.get('metadata'))), files: [...form.keys()].filter(k => k !== 'metadata') };
      const id = `0000000${c.versions.length + 1}-0000-4000-8000-000000000000`; c.versions.push({ id, number: c.versions.length + 1, metadata: { created_on: '2027-01-01T00:00:00Z', author_email: 'x', source: 'wrangler' }, annotations: {}, resources: { bindings: [], script: { etag: 'e', handlers: ['fetch'] }, script_runtime: {} } });
      for (const b of c.worker.meta.bindings) if (b.type === 'secret_text') c.secrets[b.name] = b.text; if (q.method === 'PUT') live(id);
      return say({ id, startup_time_ms: 5, deployment_id: id, tag: 't', etag: 'e', pipeline_hash: 'h', mutable_pipeline_id: 'm', resources: { script: { etag: 'e' } } }); }
    if (at === 'GET /workers/workers/food-track-api') return c.worker ? say({ id: 'w1', name: 'food-track-api', subdomain: { enabled: c.open, previews_enabled: false } }) : say(null, 404, [{ code: 10007, message: 'not found' }]);
    if (at.endsWith('/deployments')) return say(q.method === 'GET' ? { deployments: c.deployments.slice() } : live(json().versions[0].version_id));
    if (at.startsWith('GET ' + S + '/versions/')) return say(c.versions.find(v => p.endsWith(v.id)));
    if (/^GET \/d1\/database\/[^/]+\/time_travel\/bookmark$/.test(at)) return say({ bookmark: 'at ' + url.searchParams.get('timestamp') });
    if (/^POST \/d1\/database\/[^/]+\/time_travel\/restore$/.test(at)) { c.back = url.searchParams.get('bookmark'); c.onBack(); return say({ bookmark: c.back, previous_bookmark: 'just-before', message: 'ok' }); }
    if (at === 'GET ' + S + '/subdomain') return say({ enabled: c.open, previews_enabled: false });
    if (at === 'POST ' + S + '/subdomain') { c.open = json().enabled; return say({ enabled: c.open, previews_enabled: !!json().previews_enabled }); }
    if (at === 'PUT ' + S + '/schedules') { c.crons = json(); return say({ schedules: c.crons }); }
    if (at === 'GET ' + S + '/schedules') return say({ schedules: c.crons || [] });
    if (at === 'PUT ' + S + '/secrets') { const s = json(); c.secrets[s.name] = s.text; return say({ name: s.name, type: 'secret_text' }); }
    if (at === 'GET ' + S + '/secrets') return say(Object.keys(c.secrets).map(name => ({ name, type: 'secret_text' })));
    if (at === 'GET ' + S + '/settings' || at.endsWith('/script-settings')) return say({ bindings: [], tags: [], logpush: false, observability: null });
    if (at.startsWith('GET /user') || at.startsWith('GET /memberships') || at.startsWith('GET /accounts')) return say(p.includes('memberships') ? [{ account: { id: ACC, name: 'x' } }] : { id: 'u', email: 'x' });
    c.odd.push(at); say(null, 404, [{ code: 7003, message: 'pretend Cloudflare does not know ' + at }]);
  });
  return new Promise(res => srv.listen(0, () => res(Object.assign(c, { url: `http://localhost:${srv.address().port}`, end: () => srv.close() }))));
}

// ---------- GitHub's steps, word for word ----------
const file = n => fs.readFileSync(path.join(dir, `../.github/workflows/${n}.yml`), 'utf8');
function script(name) { const l = (file('server-deploy') + file('server-undo')).split('\n'), i = l.findIndex(x => x.trim().startsWith('- name: ' + name)), j = l.findIndex((x, k) => k > i && /^\s+run:/.test(x)); if (i < 0 || j < 0) throw new Error('no step ' + name);
  const one = l[j].replace(/^\s+run:\s*/, ''); if (one !== '|') return one; const pad = l[j].match(/^\s*/)[0].length + 2, out = []; for (let k = j + 1; k < l.length && (!l[k].trim() || l[k].match(/^\s*/)[0].length >= pad); k++) out.push(l[k].slice(pad)); return out.join('\n'); }
async function github(cf, over = {}, step = null) {   // a fresh checkout, as on GitHub
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-')), at = path.join(tmp, 'server'); fs.mkdirSync(at);
  for (const f of ['src', 'public', 'migrations', 'tools', 'package.json', 'wrangler.jsonc']) fs.cpSync(path.join(dir, f), path.join(at, f), { recursive: true }); fs.symlinkSync(path.join(dir, 'node_modules'), path.join(at, 'node_modules'));
  const env = { PATH: process.env.PATH, HOME: tmp, CI: 'true', GITHUB_ACTIONS: 'true', RUNNER_TEMP: tmp, WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_API_BASE_URL: cf.url, CLOUDFLARE_API_TOKEN: TOKEN, CLOUDFLARE_ACCOUNT_ID: ACC, GOOGLE_CLIENT_IDS: GID, APPLE_CLIENT_IDS: '', ANTHROPIC_API_KEY: 'sk-ant-pretend', CONTROL_KEY: 'ένας μακρύς κωδικός 2026', GITHUB_STEP_SUMMARY: path.join(tmp, 'summary.md'), ...over };
  const run = step => new Promise(res => { const p = spawn('bash', ['-e', '-o', 'pipefail', '-c', script(step)], { cwd: at, env }); let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => { if (loud) console.log(out); res({ code, out }); }); });
  if (step) { const r = await run(step); fs.rmSync(tmp, { recursive: true, force: true }); return r; }
  const first = await run('Look at the settings first'), then = first.code ? null : await run('Create the database'), read = f => fs.existsSync(path.join(tmp, f)) ? fs.readFileSync(path.join(tmp, f), 'utf8') : '';
  const r = { first, then, summary: read('summary.md'), address: addressIn(read('deploy.ndjson')), left: fs.existsSync(path.join(tmp, 'secrets.json')) }; fs.rmSync(tmp, { recursive: true, force: true }); return r;
}

// the stories do not depend on each other, so they run side by side
await Promise.all([
  (async () => { const cf = await cloudflare(), a = await github(cf); ok('the first run goes through to the end', a.first.code === 0 && a.then.code === 0, [a.first.out.slice(-800), a.then && a.then.out.slice(-1200), cf.odd]);
    ok('it makes one database, in the EU', cf.dbs.length === 1 && cf.dbs[0].name === 'food-track' && cf.dbs[0].jurisdiction === 'eu', cf.dbs);
    const tables = cf.sql ? cf.sql.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(t => t.name) : []; ok('… with all its tables', ['users', 'sessions', 'records', 'settings', 'copy_days', 'hubs', 'posts', 'd1_migrations'].every(t => tables.includes(t)), tables);
    const m = cf.worker ? cf.worker.meta : { bindings: [] }, bind = Object.fromEntries(m.bindings.map(b => [b.name, b])); ok('the server knows its database, its brakes and the Google id', bind.DB && (bind.DB.id || bind.DB.database_id) === (cf.dbs[0] || {}).uuid && ['BRAKE_DOOR', 'BRAKE_SIGNIN', 'BRAKE_ADDRESS', 'BRAKE_PERSON', 'BRAKE_COUNT'].every(b => bind[b]) && bind.GOOGLE_CLIENT_IDS.text === GID, m.bindings);
    ok('the control room\'s page goes along', (cf.assets || []).includes('/control/index.html'), cf.assets); ok('the nightly clean-up is planned', JSON.stringify(cf.crons).includes('17 3 * * *'), cf.crons);
    ok('it is reachable, at the address the summary names', cf.open === true && a.address === 'https://food-track-api.petros.workers.dev', [cf.open, a.address]);
    ok('both secrets arrive as they were typed, Greek letters too', cf.secrets.CONTROL_KEY === 'ένας μακρύς κωδικός 2026' && cf.secrets.ANTHROPIC_API_KEY === 'sk-ant-pretend', cf.secrets); ok('… and are printed nowhere', !/sk-ant-pretend|μακρύς/.test(a.first.out + a.then.out + a.summary) && !a.left);
    ok('one deploy is one version', cf.deployments.length === 1, cf.deployments.length);
    // step 8: run it again
    cf.sql.exec("INSERT INTO settings (key, value) VALUES ('aiDay', '7')"); const b = await github(cf, { ANTHROPIC_API_KEY: '' }); ok('the second run keeps the database and what is in it', b.then && b.then.code === 0 && cf.dbs.length === 1 && cf.sql.prepare("SELECT value FROM settings WHERE key = 'aiDay'").get().value === '7', b.then && b.then.out.slice(-1200));
    ok('… and a key that is not in GitHub any more stays as it was', cf.secrets.ANTHROPIC_API_KEY === 'sk-ant-pretend' && !cf.worker.meta.bindings.some(x => x.name === 'ANTHROPIC_API_KEY'));
    // the undo button
    const undo = o => github(cf, { WHAT: 'program', WHEN: '', SURE: 'UNDO', ...o }, 'Put it back'), now = () => cf.deployments.at(-1).versions[0].version_id, iso = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 19) + 'Z', n = cf.deployments.length;
    const u0 = await undo({ SURE: 'undo' }); ok('undo: without the word UNDO nothing happens', u0.code !== 0 && cf.deployments.length === n && !cf.back, u0.out);
    const u1 = await undo({}); ok('undo: the program from before the last deploy is back', u1.code === 0 && cf.deployments.length === n + 1 && now() === cf.versions[0].id, [u1.out.slice(-900), cf.deployments.map(d => d.versions[0].version_id)]);
    const bad = await Promise.all(['', 'yesterday', '2027-01-31 18:00', iso(8), iso(-1), '2026-13-40T00:00:00Z', '$(touch /tmp/x)'].map(WHEN => undo({ WHAT: 'database', WHEN }))); ok('undo: a moment that makes no sense, or lies too far back, changes nothing', bad.every(x => x.code !== 0 && /Nothing was changed/.test(x.out)) && !cf.back, bad.map(x => x.out));
    // four people: one left since then, one took back the yes to the copy, one took it back and said yes again, one changed nothing. The database that comes back knows nothing of it
    const id = n => `${n}0000000-0000-4000-8000-000000000000`, tok = n => String(n).repeat(64), T = Date.now(), q = s => cf.sql.prepare(s).all(), later = [], before = () => cf.sql.exec(`DELETE FROM users; DELETE FROM sessions; DELETE FROM events; DELETE FROM records; DELETE FROM gone;
      ${[1, 2, 3, 4].map(n => `INSERT INTO users (id, created_at, name, copy_at, copy_to, agreed_at, agreed_to) VALUES ('${id(n)}', 1, 'Secret Name ${n}', 1000, 1, 5, 1); INSERT INTO identities (provider, subject, user_id) VALUES ('google', 's${n}', '${id(n)}') ON CONFLICT DO NOTHING; INSERT INTO sessions (token_hash, user_id, expires_at, created_at, used_at) VALUES ('${tok(n)}', '${id(n)}', 9e12, 1, 1); INSERT INTO records (user_id, name, key, value, updated_at, seq) VALUES ('${id(n)}', 'weights', 'd', '70', 1, 1); INSERT INTO hubs (user_id, name, lower, code, agreed_at, agreed_to) VALUES ('${id(n)}', 'Secret Name ${n}', 's${n}', 'AAAAA', 1, 1); INSERT INTO posts (id, user_id, at, body) VALUES ('${n}a', '${id(n)}', 1, '{}'), ('${n}b', '${id(n)}', 1, '{}'); INSERT INTO comments (id, post_id, user_id, owner_id, at, text) VALUES (${n}, '4a', '${id(n)}', '${id(4)}', 1, 'x');`).join(' ').replace(/INSERT INTO comments[^;]*;/g, m => (later.push(m), ''))} ${later.splice(0).join(' ')}
      INSERT INTO links (user_id, other_id, state, at) VALUES ('${id(3)}', '${id(4)}', 'friend', 1), ('${id(4)}', '${id(3)}', 'friend', 1);`);
    before(); const ev = (n, text) => cf.sql.prepare("INSERT INTO events (at, kind, user_id, text) VALUES (?, 'person', ?, ?)").run(T - 1000, id(n), text);
    cf.sql.exec(`DELETE FROM users WHERE id = '${id(1)}'; DELETE FROM sessions WHERE token_hash IN ('${tok(1)}', '${tok(4)}'); INSERT INTO gone (who, until, month, requests, micros, used_day, used, blocked) VALUES ('${'ab'.repeat(32)}', 9e12, '2027-01', 3, 4, 5, 6, 1);`);
    // in the Social Hub: 2 left it, 3 deleted a post and a comment, 4 stopped being friends with 3 and blocked them
    cf.sql.exec(`DELETE FROM hubs WHERE user_id = '${id(2)}'; DELETE FROM posts WHERE id = '3b'; DELETE FROM comments WHERE id = 3; DELETE FROM links; INSERT INTO links (user_id, other_id, state, at) VALUES ('${id(4)}', '${id(3)}', 'blocked', 2);`); ev(2, 'Took back the yes to the Social Hub: everything there is deleted');
    ev(1, 'Somebody deleted their own account'); ev(2, 'Took back the yes to the online copy: it is deleted'); ev(2, 'Took back the yes to the shared AI'); ev(3, 'Took back the yes to the online copy: it is deleted'); ev(3, 'Agreed to the online copy, 16 or older (text 1)'); cf.onBack = before;
    const at = iso(1), u2 = await undo({ WHAT: 'database', WHEN: at }); ok('undo: the database goes back to the moment asked for, the phones are told, and the log says how to take it back', u2.code === 0 && Date.parse(cf.back.slice(3)) === Date.parse(at) && /just-before/.test(u2.out) && q('SELECT copy_at FROM users WHERE id > \'3\'').every(r => r.copy_at === 1001), [u2.out.slice(-900), cf.back]);
    const now2 = [q('SELECT id FROM users ORDER BY id').map(r => r.id[0]), q('SELECT user_id FROM records ORDER BY 1').map(r => r.user_id[0]), q('SELECT token_hash FROM sessions ORDER BY 1').map(r => r.token_hash[0]), q('SELECT copy_at, agreed_to FROM users ORDER BY id').map(r => [r.copy_at, r.agreed_to]), q('SELECT blocked FROM gone').length];
    ok('… and what people deleted since then is deleted again, signed-out phones stay out, a block stays', JSON.stringify(now2) === JSON.stringify([['2', '3', '4'], ['3', '4'], ['2', '3'], [[null, null], [1001, 1], [1001, 1]], 1]), now2); { const h = [q('SELECT user_id FROM hubs ORDER BY 1').map(r => r.user_id[0]), q('SELECT id FROM posts ORDER BY 1').map(r => r.id), q('SELECT id FROM comments ORDER BY 1').map(r => r.id), q('SELECT user_id, state FROM links').map(r => r.user_id[0] + r.state)]; ok('… the same in the Social Hub: who left stays out, deleted posts and comments stay deleted, a block stays', JSON.stringify(h) === JSON.stringify([['3', '4'], ['3a', '4a', '4b'], [4], ['4blocked']]), h); }
    ok('… and the log, which everybody can read, names nobody', !/Secret Name|0000-4000-8000|2222222222/.test(u2.out), u2.out);
    // the tables themselves are gone: it still goes back
    cf.sql.exec('ALTER TABLE events RENAME TO lost'); cf.onBack = () => { cf.sql.exec('ALTER TABLE lost RENAME TO events'); before(); }; const u3 = await undo({ WHAT: 'database', WHEN: at }); ok('undo: a broken database comes back too, and everybody signs in again', u3.code === 0 && q('SELECT id FROM users').length === 4 && !q('SELECT token_hash FROM sessions').length && /could not be looked up/.test(u3.out), u3.out.slice(-1200)); ok('the pretend Cloudflare knew every request', !cf.odd.length, [...new Set(cf.odd)]); cf.end(); })(),
  (async () => { const cf = await cloudflare(); cf.subdomain = null; const a = await github(cf); ok('no name picked for the address yet: it stops before anything is made, and says which step', a.first.code !== 0 && /step 2/.test(a.summary) && !cf.dbs.length && !cf.worker, [a.first.code, a.summary]); cf.end(); })(),
  (async () => { const cf = await cloudflare(); cf.noD1 = true; const a = await github(cf); ok('a token without the D1 permission: said, with the step', a.first.code !== 0 && /D1/.test(a.summary) && /step 3/.test(a.summary) && !cf.worker, a.summary); cf.end(); })(),
  (async () => { const cf = await cloudflare(), a = await github(cf, { CLOUDFLARE_API_TOKEN: 'mistyped' }); ok('a wrong token: said, with the step', a.first.code !== 0 && /CLOUDFLARE_API_TOKEN/.test(a.summary) && !cf.dbs.length, a.summary); cf.end(); })(),
]);
console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
