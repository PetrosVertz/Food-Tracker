// Food Track server (Cloudflare Worker + D1). What it does and how to put it online: server/README.md
import { ApiError, json, list } from './http.js';
import { deleteAccount, me, requireUser, signIn, signOut } from './accounts.js';
import { pull, push } from './sync.js';

// /v1 stays as it is for good: app-store versions on people's phones keep calling it. A breaking change becomes /v2 next to it.
async function route(req, env, url) {
  const at = req.method + ' ' + url.pathname;
  if (at === 'GET /v1/health') { await env.DB.prepare('SELECT seq FROM users LIMIT 1').first(); return json({ ok: true }); }
  if (at === 'POST /v1/auth/signin') return signIn(req, env);
  const signedIn = {
    'GET /v1/me': u => me(u),
    'DELETE /v1/me': u => deleteAccount(u, env),
    'POST /v1/auth/signout': u => signOut(u, env),
    'POST /v1/sync/push': u => push(req, u, env),
    'GET /v1/sync/pull': u => pull(url, u, env),
  };
  if (!Object.hasOwn(signedIn, at)) throw new ApiError(404, 'not_found');
  return signedIn[at](await requireUser(req, env));
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin'), allowed = origin && list(env.ALLOWED_ORIGINS).includes(origin);
    let res;
    if (req.method === 'OPTIONS') res = new Response(null, { status: 204 });
    else {
      try { res = await route(req, env, new URL(req.url)); }
      catch (e) {
        if (e instanceof ApiError) res = json({ error: { code: e.code, ...e.extra } }, e.status);
        else { console.error('unexpected', e && e.message); res = json({ error: { code: 'server' } }, 500); }
      }
    }
    res.headers.set('vary', 'Origin');
    if (allowed) {
      res.headers.set('access-control-allow-origin', origin);
      if (req.method === 'OPTIONS') {
        res.headers.set('access-control-allow-methods', 'GET, POST, DELETE');
        res.headers.set('access-control-allow-headers', 'authorization, content-type');
        res.headers.set('access-control-max-age', '86400');
      }
    }
    return res;
  },
};
