// Connects the app to the server that server-deploy put online (server/README.md step 9), or takes it off again.
// It asks the real server first and writes js/data/config.js only when nothing is wrong. The change goes live when it is on main.
// Run:  node server/tools/connect.mjs https://food-track-api.NAME.workers.dev "Name" "contact address"   ·   node server/tools/connect.mjs --off
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { watch } from './deploy-check.mjs';

const FILE = new URL('../../js/data/config.js', import.meta.url);
const quoted = s => `'${s.replace(/\\/g, '').replace(/'/g, '’')}'`;   // O'Neil → O’Neil: nothing in it can end the text early
/** the new text of config.js. The name and the address stay when the server is taken off: the privacy page needs them for what was kept */
export function written(text, at, who) {
  const A = /const SERVER_URL = '[^']*';/, W = /const PRIVACY = \{ name: '[^']*', contact: '[^']*' \};/;
  if (!A.test(text) || !W.test(text)) throw new Error('config.js does not look as expected: SERVER_URL or PRIVACY not found');
  const next = text.replace(A, () => `const SERVER_URL = ${quoted(at)};`); return who ? next.replace(W, () => `const PRIVACY = { name: ${quoted(who.name)}, contact: ${quoted(who.contact)} };`) : next;
}
/** → what is wrong with what was typed, or null */
export function typed(at, name, contact) {
  let u; try { u = new URL(at); } catch { return 'The server\'s address is missing or not an address.'; }
  if (u.protocol !== 'https:' || u.pathname !== '/' || u.search || u.hash) return 'The address must look like https://food-track-api.NAME.workers.dev, with nothing after it.';
  if (!String(name || '').trim()) return 'The name for the privacy page is missing.';
  return /^\S+@\S+\.\S+$|^https:\/\/\S+$/.test(String(contact || '').trim()) ? null : 'The contact address must be an email address or a web page that starts with https://.';
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [at, name, contact] = process.argv.slice(2), text = fs.readFileSync(FILE, 'utf8');
  if (at === '--off') { fs.writeFileSync(FILE, written(text, '')); console.log('The app no longer knows a server. It goes live with the next change on main; people keep everything on their phones.'); process.exit(0); }
  const bad = typed(at, name, contact); if (bad) { console.error(bad); process.exit(1); }
  const base = at.replace(/\/+$/, ''), rows = await watch(base, { wait: 5000 }); for (const [ok, what, said] of rows) console.log(`${ok ? 'ok   ' : ok === null ? 'note ' : 'WRONG'} ${what} ${said}`);
  if (rows.some(r => r[0] === false)) { console.error('Nothing was written.'); process.exit(1); }
  fs.writeFileSync(FILE, written(text, base, { name: name.trim(), contact: contact.trim() })); console.log('js/data/config.js is written. Next: node tools/check.js --boot --strict, then a pull request.');
}
