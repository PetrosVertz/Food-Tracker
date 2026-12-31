// The undo button (.github/workflows/server-undo.yml): the server's program from before the last deploy, or everything saved as it was at a moment of the
// last 7 days. Going back with the database would also bring back what people had deleted since then, so that is looked up first and done again afterwards:
// deleted accounts, a yes that was taken back, phones that were signed out. Nothing about a person is printed (the log of a public repository is public).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { OWNED } from '../src/accounts.js';

const env = process.env, say = t => { console.log(t); if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, t + '\n\n'); }, stop = t => { say(t); process.exit(1); };
const wrangler = (...a) => execFileSync('npx', ['wrangler', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 28 });
const sql = q => JSON.parse(wrangler('d1', 'execute', 'food-track', '--remote', '--yes', '--json', '--command', q)).at(-1).results || [];
const hex = v => /^[0-9a-f-]{16,64}$/.test(v), inList = l => l.filter(hex).map(v => `'${v}'`).join(', '), parts = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, (i + 1) * n));

if (env.SURE !== 'UNDO') stop('Nothing was changed: type UNDO in the last field.');
if (env.WHAT === 'program') {
  wrangler('rollback', '--name', 'food-track-api', '--yes', '--message', 'server-undo');
  say('The server\'s program is the one from before the last deploy. What is saved was not touched.'); process.exit(0);
}
if (env.WHAT !== 'database') stop('Nothing was changed: choose program or database.');
const when = /^20\d\d-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/.test(env.WHEN || '') ? Date.parse(env.WHEN) : NaN;
if (Number.isNaN(when)) stop('Nothing was changed: the moment must look like 2027-01-31T18:00:00Z (UTC, two hours behind Greece in winter and three in summer).');
if (when >= Date.now() || when < Date.now() - 7 * 864e5) stop('Nothing was changed: the moment must lie within the last 7 days.');
const db = JSON.parse(wrangler('d1', 'list', '--json')).find(d => d.name === 'food-track'); if (!db) stop('Nothing was changed: there is no database.');
const conf = fs.readFileSync('wrangler.jsonc', 'utf8'); fs.writeFileSync('wrangler.jsonc', conf.replace('00000000-0000-0000-0000-000000000000', db.uuid));

// what people did since then, from the list of events. When the database is too broken to ask, everybody is signed out afterwards, to be safe
let since = null, phones = null, gone = [];
try {
  since = sql(`SELECT user_id, text FROM events WHERE at >= ${when} AND user_id IS NOT NULL AND kind IN ('person', 'control') ORDER BY id`);
  phones = sql('SELECT token_hash FROM sessions').map(r => r.token_hash); gone = sql(`SELECT * FROM gone WHERE until > ${Date.now()}`);
} catch { console.log('The database could not be asked what happened since then.'); }
const last = (yes, no) => { const m = new Map(); (since || []).forEach(e => { if (e.text.startsWith(yes)) m.delete(e.user_id); else if (e.text.startsWith(no)) m.set(e.user_id, 1); }); return [...m.keys()]; };   // only who did not say yes again later
const left = [...new Set((since || []).filter(e => /^(Somebody deleted their own account|An account was deleted)/.test(e.text)).map(e => e.user_id))], noCopy = last('Agreed to the online copy', 'Took back the yes to the online copy'), noAi = last('Agreed to the shared AI', 'Took back the yes to the shared AI');

console.log(wrangler('d1', 'time-travel', 'restore', 'food-track', `--timestamp=${env.WHEN}`, '--json'));
const again = async f => { for (let i = 1; ; i++) { try { return f(); } catch (e) { if (i === 5) stop('The database went back, but not everything was done afterwards (see the end of this run\'s log). Run server-undo again with the same moment, or tell Claude.'); await new Promise(r => setTimeout(r, i * 2000)); } } };
// every phone with the online copy sees that its copy is another one now, compares everything again and sends what is newer
await again(() => sql('UPDATE users SET copy_at = copy_at + 1 WHERE copy_at IS NOT NULL'));
for (const l of parts(left.filter(hex), 50)) for (const t of [...OWNED, 'users']) await again(() => sql(`DELETE FROM ${t} WHERE ${t === 'users' ? 'id' : 'user_id'} IN (${inList(l)})`));
for (const l of parts(noCopy.filter(hex), 50)) { await again(() => sql(`UPDATE users SET copy_at = NULL, copy_to = NULL, stored = 0 WHERE id IN (${inList(l)})`)); await again(() => sql(`DELETE FROM records WHERE user_id IN (${inList(l)})`)); }
for (const l of parts(noAi.filter(hex), 50)) await again(() => sql(`UPDATE users SET agreed_at = NULL, agreed_to = NULL WHERE id IN (${inList(l)})`));
if (phones) { const known = new Set(phones), out = (await again(() => sql('SELECT token_hash FROM sessions'))).map(r => r.token_hash).filter(h => !known.has(h)); for (const l of parts(out.filter(hex), 200)) await again(() => sql(`DELETE FROM sessions WHERE token_hash IN (${inList(l)})`)); }
else await again(() => sql('DELETE FROM sessions'));
const num = v => v === null || v === undefined ? 'NULL' : String(Number(v));
for (const g of gone) if (hex(g.who) && /^\d{4}-\d\d$/.test(g.month)) await again(() => sql(`INSERT OR REPLACE INTO gone (who, until, month, requests, micros, used_day, used, blocked, ai_on, ai_day, ai_month) VALUES ('${g.who}', ${num(g.until)}, '${g.month}', ${['requests', 'micros', 'used_day', 'used', 'blocked', 'ai_on', 'ai_day', 'ai_month'].map(k => num(g[k])).join(', ')})`));

say(`The database is as it was at ${env.WHEN}.`);
say(since ? `Done again, because it had happened since then: ${left.length} deleted account(s), ${noCopy.length} online cop${noCopy.length === 1 ? 'y' : 'ies'} turned off, ${noAi.length} yes to the AI taken back, and phones that were signed out.` : 'What people deleted since then could not be looked up, so everybody was signed out. Ask people who had left whether they are gone, and tell Claude.');
say('Look at People and Settings in the control room: blocks, limits and settings you changed since then are gone. To take the whole undo back, tell Claude; this run\'s log holds the bookmark from just before.');
