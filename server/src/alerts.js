// Messages to the owner's own phone or computer ("Tell Me on This Device" in the control room's Settings), so nobody has to look all day.
// Web Push: free and without an account. The text is locked (RFC 8291) for that one device, so Apple, Google or Mozilla only pass it on, and it
// never says a name. The server proves itself with a key it makes once (RFC 8292) and keeps in its own database.
import { ApiError, list } from './http.js';
import { hash } from './accounts.js';

const H = 36e5;
// what: [title, text, the page it opens, hours until the same thing is said again]
const SAY = {
  hello: ['This Device Is Ready', 'You hear from the control room like this.', 'settings', 0],
  wait: ['Somebody Waits for Your OK', 'They have an account, but no AI yet.', 'people/waiting', 1],
  near: ['Most of the AI Budget Is Used', '80% of this month is gone.', 'ai', 24],
  month: ["This Month's AI Budget Is Used Up", 'Nobody gets AI answers until the 1st, or until you raise it.', 'ai', 12],
  day: ["Today's AI Budget Is Used Up", 'AI answers come back with the new day, or when you raise it.', 'ai', 12],
  report: ['Somebody Reported Something', 'A post or a comment in the Social Hub. Activity says which.', 'activity/person', 1],
  key: ['The Shared AI Has Stopped', 'Claude does not accept the key, or its credit is used up.', 'activity/ai', 12],
  used: ['The Server Stops for Today', "Today's free amount is used up. It goes on by itself with the new day.", 'server', 12],
  error: ['The Server Has a Problem', 'The list says what went wrong.', 'activity/error', 6],
};
const MOST = 10;   // devices
// the four companies whose browsers take such messages; nothing is ever sent to another address
const POSTS = /^https:\/\/(fcm\.googleapis\.com|([\w-]+\.)?push\.apple\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com)\/[\w\-./:=%~?&+]{1,900}$/;

const words = s => new TextEncoder().encode(s), join = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
export const b64 = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' };
const stretch = async (salt, from, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', from, 'HKDF', false, ['deriveBits']), n * 8));

/** locks a text for one device. mine and salt are new for every message (given only by the test, which compares with the example in RFC 8291) */
export async function lock(text, device, mine, salt = crypto.getRandomValues(new Uint8Array(16))) {
  mine = mine || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const theirs = raw(device.p256dh), own = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
  const both = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, EC, false, []) }, mine.privateKey, 256));
  const secret = await stretch(raw(device.auth), both, join(words('WebPush: info\0'), theirs, own), 32);
  const key = await crypto.subtle.importKey('raw', await stretch(salt, secret, words('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await stretch(salt, secret, words('Content-Encoding: nonce\0'), 12);
  return join(salt, [0, 0, 16, 0, own.length], own, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(words(text), [2]))));
}

/** the server's own key: made once, the first time somebody asks for it */
async function serverKey(db) {
  const read = () => db.prepare("SELECT value FROM settings WHERE key = 'alert-key'").first('value'); let v = await read();
  if (!v) {
    const k = await crypto.subtle.generateKey(SIGN, true, ['sign']);
    await db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('alert-key', ?)").bind(JSON.stringify({ open: b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), own: await crypto.subtle.exportKey('jwk', k.privateKey) })).run(); v = await read();
  }
  return JSON.parse(v);
}
async function send(env, key, d, what) {
  const [title, text, go] = SAY[what], site = list(env.ALLOWED_ORIGINS).find(o => o.startsWith('https://')) || 'https://localhost';
  const said = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(d.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: site }].map(x => b64(words(JSON.stringify(x)))).join('.');
  const sign = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', key.own, SIGN, false, ['sign']), words(said));
  const r = await fetch(d.endpoint, { method: 'POST', body: await lock(JSON.stringify({ id: what, title, text, go }), d), signal: AbortSignal.timeout(8000),
    headers: { authorization: `vapid t=${said}.${b64(new Uint8Array(sign))}, k=${key.open}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', topic: what, urgency: 'high' } });
  await r.text(); return r.status;
}

const lately = {};   // when it was said, while the database cannot keep it
/** tells every device of the owner, not more often than the list above says. Never throws: a message must not break what it is about */
export async function tell(env, what) {
  const db = env.DB, now = Date.now();
  try {
    const devices = (await db.prepare('SELECT * FROM owner_devices').all()).results; if (!devices.length) return;
    const before = now - SAY[what][3] * H; if (lately[what] > before) return;
    try { if (!await db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value WHERE CAST(value AS INTEGER) <= ? RETURNING key').bind('told-' + what, String(now), before).first()) return; } catch { lately[what] = now; }
    const key = await serverKey(db);
    await Promise.all(devices.map(async d => { const s = await send(env, key, d, what); if (s === 404 || s === 410) await db.prepare('DELETE FROM owner_devices WHERE id = ?').bind(d.id).run(); else if (s >= 300) console.error('alert', s); }).map(p => p.catch(e => console.error('alert', e && e.message))));
  } catch (e) { console.error('alert', e && e.message); }
}

// ---------- the control room's side ----------
export async function devices(env) {
  return { key: (await serverKey(env.DB)).open, devices: (await env.DB.prepare('SELECT id, name, created_at AS at FROM owner_devices ORDER BY created_at').all()).results };
}
/** a new device: it gets a first message at once. When that cannot be delivered, it is not kept */
export async function addDevice(env, b) {
  const is = (v, n) => { try { return typeof v === 'string' && v.length < 200 && raw(v).length === n; } catch { return false; } };
  if (typeof b.endpoint !== 'string' || !POSTS.test(b.endpoint) || !is(b.p256dh, 65) || !is(b.auth, 16) || typeof b.name !== 'string' || b.name.length > 40) throw new ApiError(400, 'bad_value');
  const id = (await hash(b.endpoint)).slice(0, 16), d = { ...b, id };
  if (await env.DB.prepare('SELECT count(*) AS n FROM owner_devices WHERE id != ?').bind(id).first('n') >= MOST) throw new ApiError(409, 'many_devices');
  let s = 0; try { s = await send(env, await serverKey(env.DB), d, 'hello'); } catch (e) { console.error('alert', e && e.message); }
  if (s < 200 || s > 299) throw new ApiError(502, 'not_told');
  await env.DB.prepare('INSERT OR REPLACE INTO owner_devices (id, endpoint, p256dh, auth, name, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, b.endpoint, b.p256dh, b.auth, b.name, Date.now()).run();
  return { id };
}
export const dropDevice = (env, id) => env.DB.prepare('DELETE FROM owner_devices WHERE id = ?').bind(id).run();
