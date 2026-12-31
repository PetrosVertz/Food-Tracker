// Checks the "ID token" a phone gets from Google or Apple. Works the same for the website and for a Capacitor app:
// both end up with an ID token, only the client id (aud) differs, so every platform's client id is listed in the settings.
import { ApiError, list } from './http.js';

const PROVIDERS = {
  google: { keys: 'https://www.googleapis.com/oauth2/v3/certs', issuers: ['https://accounts.google.com', 'accounts.google.com'], ids: 'GOOGLE_CLIENT_IDS' },
  apple: { keys: 'https://appleid.apple.com/auth/keys', issuers: ['https://appleid.apple.com'], ids: 'APPLE_CLIENT_IDS' },
};
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, KEEP = 3600e3, SPARE = 24 * 3600e3, RETRY = 60e3, SKEW = 60;
const sha256 = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const cache = {};   // provider → { at, keys }; public keys only

const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(bytes(s)));

async function findKey(provider, kid) {
  const have = cache[provider], age = have ? Date.now() - have.at : Infinity;
  const hit = have && have.keys.find(k => k.kid === kid);
  if (hit && age < KEEP) return hit;
  if (!hit && age < RETRY) return null;   // made-up key ids cannot make us ask Google again and again
  let keys;
  try {
    const r = await fetch(PROVIDERS[provider].keys, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error('status ' + r.status);
    keys = (await r.json()).keys;
    if (!Array.isArray(keys)) throw new Error('no keys');
  } catch {
    if (hit && age < SPARE) return hit;   // Google cannot be reached for a moment: the key it gave us earlier today is still good
    throw new ApiError(503, 'provider_down');
  }
  cache[provider] = { at: Date.now(), keys };
  return keys.find(k => k.kid === kid) || null;
}

/** → { subject: the provider's stable id for this person, name: theirs, or null }. Throws when the token is not genuine, not for this app, or expired. */
export async function verifyIdToken(env, provider, token, nonce) {
  const p = Object.hasOwn(PROVIDERS, provider) ? PROVIDERS[provider] : null, ids = p ? list(env[p.ids]) : [];
  if (!ids.length) throw new ApiError(400, 'provider_off');
  const bad = () => new ApiError(401, 'bad_token');
  if (typeof token !== 'string' || token.length > 8192) throw bad();
  const seg = token.split('.');
  if (seg.length !== 3) throw bad();
  let head, claims, sig;
  try { head = part(seg[0]); claims = part(seg[1]); sig = bytes(seg[2]); } catch { throw bad(); }
  if (!head || !claims || head.alg !== 'RS256') throw bad();
  const jwk = await findKey(provider, head.kid);
  if (!jwk) throw bad();
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, RSA, false, ['verify']);
  if (!await crypto.subtle.verify(RSA, key, sig, new TextEncoder().encode(seg[0] + '.' + seg[1]))) throw bad();
  const now = Date.now() / 1000;
  if (!p.issuers.includes(claims.iss) || !ids.includes(claims.aud) || !(claims.exp > now - SKEW) || typeof claims.sub !== 'string' || !claims.sub) throw bad();
  // the app's one-time word: a token made for one sign-in cannot be used for another. (Apple's phones send its fingerprint instead.)
  if ((claims.nonce || nonce) && claims.nonce !== nonce && claims.nonce !== await sha256(String(nonce))) throw bad();
  return { subject: claims.sub, name: typeof claims.name === 'string' && claims.name.trim().slice(0, 60) || null };
}
