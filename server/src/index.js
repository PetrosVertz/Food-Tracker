// Food Track server (Cloudflare Worker + D1). What it does and how to put it online: server/README.md
import { ApiError, json, list } from './http.js';
import { consent, copyConsent, deleteAccount, me, meAlso, mine, requireUser, signIn, signOut } from './accounts.js';
import { myRecords, pageAlso, pull, push, pushAlso } from './sync.js';
import { aiAlso, aiError, messages, models } from './ai.js';
import { control } from './control.js';
import { countTraffic, getSettings, note, usedUp } from './settings.js';
import { tidy } from './tidy.js';
import { tell } from './alerts.js';
import { brake, lineOf, seldom } from './brakes.js';
import * as hub from './social.js';

const FOR_BLOCKED = ['DELETE /v1/me', 'GET /v1/me/data', 'GET /v1/me/records', 'GET /v1/me/hub', 'POST /v1/auth/signout', 'POST /v1/me/consent', 'POST /v1/me/copy', 'POST /v1/hub/leave', 'GET /v1/hub/photo'];   // a blocked person may still take back a yes (not give it), take their data and go

// /v1 stays as it is for good: app-store versions on people's phones keep calling it. A breaking change becomes /v2 next to it.
async function route(req, env, url, ctx, from) {
  const at = req.method + ' ' + url.pathname, room = url.pathname.startsWith('/control/api/');
  await brake(env, room ? 'BRAKE_DOOR' : at === 'POST /v1/auth/signin' ? 'BRAKE_SIGNIN' : 'BRAKE_ADDRESS', from);
  if (at === 'GET /v1/health') { await env.DB.prepare('SELECT seq FROM users LIMIT 1').first(); return json({ ok: true }); }
  // what the app needs before anybody is signed in. The first Google id is the website's.
  if (at === 'GET /v1/config') { const set = await getSettings(env.DB); return json({ google: list(env.GOOGLE_CLIENT_IDS)[0] || null, ai: !!env.ANTHROPIC_API_KEY, copy: set.syncOn, hub: set.hubOn }); }
  if (at === 'POST /v1/auth/signin') return signIn(req, env, ctx);
  if (room) return control(req, env, url);
  const signedIn = {
    'GET /v1/me': u => me(u, env),
    'GET /v1/me/data': u => mine(u, env),
    'GET /v1/me/records': u => myRecords(url, u),
    'GET /v1/me/hub': u => hub.myList(url, u, env),
    'POST /v1/me/consent': u => consent(req, u, env),
    'POST /v1/me/copy': u => copyConsent(req, u, env),
    'DELETE /v1/me': u => deleteAccount(u, env),
    'POST /v1/auth/signout': u => signOut(u, env),
    'POST /v1/sync/push': u => push(req, u, env),
    'GET /v1/sync/pull': u => pull(url, u),
    'POST /v1/hub/join': u => hub.join(req, u, env), 'POST /v1/hub/leave': u => hub.leave(req, u, env), 'POST /v1/hub/name': u => hub.rename(req, u, env), 'POST /v1/hub/card': u => hub.card(req, u, env),
    'GET /v1/hub/friends': u => hub.friends(u), 'POST /v1/hub/find': u => hub.find(req, u, env), 'POST /v1/hub/ask': u => hub.ask(req, u, env), 'POST /v1/hub/friend': u => hub.friend(req, u, env),
    'GET /v1/hub/feed': u => hub.feed(url, u, env), 'GET /v1/hub/talk': u => hub.talk(u), 'GET /v1/hub/photo': u => hub.photo(u), 'GET /v1/hub/faces': u => hub.faces(u),
    'POST /v1/hub/post': u => hub.post(req, u, env), 'POST /v1/hub/unpost': u => hub.unpost(req, u, env), 'POST /v1/hub/bump': u => hub.bump(req, u, env), 'POST /v1/hub/comment': u => hub.comment(req, u, env),
    'POST /v1/hub/uncomment': u => hub.uncomment(req, u, env), 'POST /v1/hub/report': u => hub.report(req, u, env), 'POST /v1/hub/beat': u => hub.beat(req, url, u, env), 'POST /v1/hub/ping': u => hub.ping(req, u, env),
    'POST /ai/v1/messages': u => messages(req, u, env, ctx),
    'GET /ai/v1/models': () => models(),
  };
  if (!Object.hasOwn(signedIn, at)) throw new ApiError(404, 'not_found');
  const also = { 'GET /v1/me': meAlso, 'GET /v1/me/records': pageAlso(url), 'GET /v1/sync/pull': pageAlso(url), 'POST /v1/sync/push': pushAlso, 'POST /ai/v1/messages': aiAlso };   // what they need to read goes along with "who is this?"
  const u = await requireUser(req, env, ctx, FOR_BLOCKED.includes(at), url.pathname.startsWith('/v1/hub/') ? hub.readsOf(at, url) : also[at]);
  await brake(env, 'BRAKE_PERSON', u.id);
  return signedIn[at](u);
}

// which line of the traffic table a request belongs to; made-up addresses, strangers, the health check and the control room itself are not counted
const areaOf = (path, status) => path.startsWith('/control/') ? (status === 401 ? 'door' : null) : status === 404 || (status === 401 && path !== '/v1/auth/signin') ? null
  : path.startsWith('/ai/') ? 'ai' : path.startsWith('/v1/sync/') ? 'sync' : path.startsWith('/v1/hub/') ? 'hub' : path.startsWith('/v1/auth/') ? 'signin' : path.startsWith('/v1/me') ? 'account' : null;

// each count is a write, and the Social Hub is asked many times a day (beat most of all): one in so many is written down, and stands for all of them
const oneIn = (path, status) => status >= 400 || !path.startsWith('/v1/hub/') ? 1 : path === '/v1/hub/beat' ? 25 : 5;

export default {
  async fetch(req, env, ctx) {
    const start = Date.now(), url = new URL(req.url), ai = url.pathname.startsWith('/ai/'), from = lineOf(req.headers.get('cf-connecting-ip'));
    const origin = req.headers.get('origin'), allowed = origin && list(env.ALLOWED_ORIGINS).includes(origin);
    let res, slow = false;
    if (req.method === 'OPTIONS') res = new Response(null, { status: 204 });
    else {
      try { res = await route(req, env, url, ctx, from); }
      catch (e) {
        slow = e instanceof ApiError && e.code === 'slow_down';   // not even counted: a flood must not write into the database
        if (e instanceof ApiError) res = ai ? aiError(e.status, e.code, null, e.code === 'slow_down' ? 60 : 0) : json({ error: { code: e.code, ...e.extra } }, e.status);
        else if (usedUp(e)) { console.error('used up', e.message); ctx.waitUntil(tell(env, 'used')); res = json({ error: { code: 'day_used' } }, 503); }
        else { console.error('unexpected', e && e.message); ctx.waitUntil(Promise.all([note(env, 'error', `${req.method} ${url.pathname.replace(/[0-9a-f-]{36}/, '…')}: ${e && e.message}`), tell(env, 'error')])); res = json({ error: { code: 'server' } }, 500); }
      }
      const area = areaOf(url.pathname, res.status);
      if (area && !slow && (res.status < 400 || await seldom(env, from))) { const n = oneIn(url.pathname, res.status); if (n === 1 || Math.random() * n < 1) ctx.waitUntil(countTraffic(env, area, res.status, Date.now() - start, n)); }
    }
    res.headers.set('vary', 'Origin');
    if (allowed && !url.pathname.startsWith('/control/')) {
      res.headers.set('access-control-allow-origin', origin);
      res.headers.set('access-control-expose-headers', 'retry-after');   // how long to wait: a web page may read it only when it is named here
      if (req.method === 'OPTIONS') {
        res.headers.set('access-control-allow-methods', 'GET, POST, DELETE');
        res.headers.set('access-control-allow-headers', 'authorization, content-type, x-app, x-job, x-api-key, anthropic-version');
        res.headers.set('access-control-max-age', '86400');
      }
    }
    return res;
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(tidy(env).catch(e => Promise.all([note(env, 'error', 'The nightly clean-up failed: ' + (e && e.message)), tell(env, 'error')]))); },
};
