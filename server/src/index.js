// Food Track server (Cloudflare Worker + D1). What it does and how to put it online: server/README.md
import { ApiError, json, list } from './http.js';
import { deleteAccount, me, requireUser, signIn, signOut } from './accounts.js';
import { pull, push } from './sync.js';
import { aiError, messages, models } from './ai.js';
import { control } from './control.js';
import { countTraffic, note, tidy } from './settings.js';

// /v1 stays as it is for good: app-store versions on people's phones keep calling it. A breaking change becomes /v2 next to it.
async function route(req, env, url, ctx) {
  const at = req.method + ' ' + url.pathname;
  if (at === 'GET /v1/health') { await env.DB.prepare('SELECT seq FROM users LIMIT 1').first(); return json({ ok: true }); }
  // what the app needs before anybody is signed in. The first Google id is the website's.
  if (at === 'GET /v1/config') return json({ google: list(env.GOOGLE_CLIENT_IDS)[0] || null, ai: !!env.ANTHROPIC_API_KEY });
  if (at === 'POST /v1/auth/signin') return signIn(req, env);
  if (url.pathname.startsWith('/control/api/')) return control(req, env, url);
  const signedIn = {
    'GET /v1/me': u => me(u, env),
    'DELETE /v1/me': u => deleteAccount(u, env),
    'POST /v1/auth/signout': u => signOut(u, env),
    'POST /v1/sync/push': u => push(req, u, env),
    'GET /v1/sync/pull': u => pull(url, u, env),
    'POST /ai/v1/messages': u => messages(req, u, env, ctx),
    'GET /ai/v1/models': () => models(),
  };
  if (!Object.hasOwn(signedIn, at)) throw new ApiError(404, 'not_found');
  return signedIn[at](await requireUser(req, env));
}

// which line of the traffic table a request belongs to; made-up addresses, the health check and the control room itself are not counted
const areaOf = (path, status) => path.startsWith('/control/') ? (status === 401 ? 'door' : null) : status === 404 ? null
  : path.startsWith('/ai/') ? 'ai' : path.startsWith('/v1/sync/') ? 'sync' : path.startsWith('/v1/auth/') ? 'signin' : path === '/v1/me' ? 'account' : null;

export default {
  async fetch(req, env, ctx) {
    const start = Date.now(), url = new URL(req.url), ai = url.pathname.startsWith('/ai/');
    const origin = req.headers.get('origin'), allowed = origin && list(env.ALLOWED_ORIGINS).includes(origin);
    let res;
    if (req.method === 'OPTIONS') res = new Response(null, { status: 204 });
    else {
      try { res = await route(req, env, url, ctx); }
      catch (e) {
        if (e instanceof ApiError) res = ai ? aiError(e.status, e.code) : json({ error: { code: e.code, ...e.extra } }, e.status);
        else { console.error('unexpected', e && e.message); ctx.waitUntil(note(env, 'error', `${req.method} ${url.pathname.replace(/[0-9a-f-]{36}/, '…')}: ${e && e.message}`)); res = json({ error: { code: 'server' } }, 500); }
      }
      const area = areaOf(url.pathname, res.status);
      if (area) ctx.waitUntil(countTraffic(env, area, res.status, Date.now() - start));
    }
    res.headers.set('vary', 'Origin');
    if (allowed && !url.pathname.startsWith('/control/')) {
      res.headers.set('access-control-allow-origin', origin);
      if (req.method === 'OPTIONS') {
        res.headers.set('access-control-allow-methods', 'GET, POST, DELETE');
        res.headers.set('access-control-allow-headers', 'authorization, content-type, x-app, x-job, x-api-key, anthropic-version');
        res.headers.set('access-control-max-age', '86400');
      }
    }
    return res;
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(tidy(env).catch(e => note(env, 'error', 'The nightly clean-up failed: ' + (e && e.message)))); },
};
