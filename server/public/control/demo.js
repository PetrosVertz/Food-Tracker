// The control room without a server: made-up people and numbers for /control/?demo. The buttons work, nothing is saved.
const DAY = 864e5, now = Date.now(), today = Math.floor(now / DAY), month = t => new Date(t).toISOString().slice(0, 7);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, id = n => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
const mark = (o, was, now) => ({ o, was, now });
const settings = { signups: true, maxUsers: 50, aiOn: true, aiDay: 50, aiMonth: 500000, aiTotal: 5000000, aiDayTotal: 1000000, syncOn: true, syncDay: 30000, hubOn: true, pausedUntil: 0, aiNeedsOk: true, smart: true, saverAt: 80, notice: '', noticeEl: '' };
const JOBS = [['coach-food', .12], ['food-coach', .18], ['coach-gym', .24], ['food-suggest', .14], ['food-coach-photo', .1], ['fridge', .08], ['food-meal', .08], ['coach-gym-live', .06]], FAST = 'claude-haiku-5-5', SMART = 'claude-sonnet-5-6';
// name, joined days ago, how keen (AI requests a day), chance of a day with the app, share of smart answers
const people = [['Maria K.', 118, 14, .95, .32], ['Nikos', 104, 9, .85, .3], ['Eleni P.', 96, 7, .8, .2], ['Kostas', 88, 11, .7, .12], ['Sofia', 71, 4, .75, .1], ['Dimitris A.', 60, 5, .5, .22], ['Anna', 52, 3, .6, .05], ['Giorgos T.', 40, 6, .65, .15], ['Katerina', 33, 2, .5, 0], ['Vasilis', 95, 3, .35, .1, 45], ['Ioanna', 12, 5, .9, .1], ['Test Phone', 80, 1, .1, 0, 38], ['Alex', 0, 0, 1, 0]]
  .map(([name, joined, keen, often, smart, stopped = 0], i) => ({ id: id(i + 1), name, joined, keen, often, smart, stopped, via: i % 5 === 3 ? 'apple' : 'google', createdAt: now - joined * DAY - 36e5, memo: null, blocked: false, waiting: false, own: { aiOn: null, aiDay: null, aiMonth: null, label: null }, bonus: 0, usage: [], active: [], records: Math.round(joined * often * 22) }));
for (const p of people) for (let d = today - Math.min(p.joined, 179); d <= today - p.stopped; d++) {
  const part = d === today ? .55 : 1; if (d < today && rnd() > p.often) continue; p.active.push(d);
  for (const [job, w] of JOBS) for (const model of [FAST, SMART]) { const n = Math.round(p.keen * part * w * (.4 + rnd() * 1.6) * (model === SMART ? p.smart : 1 - p.smart)); if (!n) continue;
    const tokIn = n * Math.round(3200 + rnd() * 3500), tokOut = n * Math.round(350 + rnd() * 500), r = model === FAST ? [.1, .5] : [1.1, 10];
    p.usage.push({ day: d, model, job, requests: n, failed: rnd() < .03 ? 1 : 0, refused: 0, tokIn, tokOut, micros: Math.ceil(tokIn * r[0] + tokOut * r[1]), ms: n * Math.round(model === FAST ? 1700 + rnd() * 900 : 5200 + rnd() * 3000) }); }
}
// nobody gets past a limit, so the made-up people do not either
for (const p of people) { const r = p.usage.filter(u => month(u.day * DAY) === month(now)), c = r.reduce((a, u) => a + u.micros, 0), most = p === people[0] ? 1500000 : 500000; if (c > most) r.forEach(u => { for (const k of ['micros', 'tokIn', 'tokOut']) u[k] = Math.ceil(u[k] * most / c); }); }
const [maria, , , kostas, , , , , , , , phone, alex] = people;
Object.assign(alex, { waiting: true, own: { aiOn: false, aiDay: null, aiMonth: null, label: null } }); Object.assign(maria.own, { aiMonth: 1500000 }); maria.memo = 'My sister, helps me test'; phone.memo = 'My old phone';
kostas.usage.filter(u => u.day > today - 3).forEach(u => { u.refused = 2; }); kostas.own.aiDay = kostas.usage.filter(u => u.day === today).reduce((a, u) => a + u.requests, 0) || 1; if (kostas.active.at(-1) !== today) kostas.active.push(today);
const DEVICES = [['ios/0.9.0'], ['web/0.8.2.2.5', 'ios/0.9.0'], ['android/0.9.0'], ['web/0.8.2.2.5'], ['web/0.8.1']];
people.forEach((p, i) => { p.devices = DEVICES[i % 5].map((app, k) => ({ id: String(i).padStart(15, '0') + k, app, createdAt: p.createdAt + k * 5 * DAY, usedAt: seen(p) - k * 3 * DAY })); });
function seen(p) { return p.active.length ? Math.min(now - 9e5, (p.active.at(-1) + .6) * DAY) : p.createdAt; }
const sum = (rows, k) => rows.reduce((a, x) => a + x[k], 0), ofMonth = (p, m) => p.usage.filter(u => month(u.day * DAY) === m);
const events = []; let nextId = 1; const say = (at, kind, text, p, undo = null) => events.push({ at, kind, text, userId: p ? p.id : null, id: 0, undo });
people.forEach(p => say(p.createdAt, 'person', `Joined with ${p.via === 'apple' ? 'Apple' : 'Google'}` + (p === alex ? ', waits for your OK for the AI' : ''), p));
say(now - 2.2 * 36e5, 'person', `Used all ${kostas.own.aiDay} AI requests of today`, kostas); say(now - 1.3 * DAY, 'ai', 'Claude was too busy to answer (529)', maria); say(now - 5 * DAY, 'control', 'General: new people wait for your OK → yes', null, mark(settings, { aiNeedsOk: false }, { aiNeedsOk: true })); say(now - 9 * DAY, 'control', 'AI cost a month → $1.50', maria, mark(maria.own, { aiMonth: null }, { aiMonth: 1500000 })); say(now - 11 * DAY, 'control', 'your note → changed', maria); say(now - 16 * DAY, 'error', 'POST /v1/sync/push: D1_ERROR: storage timeout'); say(now - 21 * DAY, 'control', 'General: AI cost a month, everybody → $5.00');
say(now - 3.4 * 36e5, 'person', 'Somebody reported a comment: "You lift like my grandma"', kostas); events[events.length - 1].about = { kind: 'comment', by: 'Kostas_K', at: now - 4 * 36e5, text: 'You lift like my grandma' };
events.sort((a, b) => a.at - b.at).forEach(e => { e.id = nextId++; });
const log = (text, p, undo = null) => events.push({ at: Date.now(), kind: 'control', text, userId: p ? p.id : null, id: nextId++, undo });
const tells = [{ id: 'd1d2d3d4d5d6d7d8', name: 'iPhone', at: now - 9 * DAY }];   // the owner's devices that get messages
const shut = [{ id: 'a1b2c3d4e5f60718', at: now - 12 * DAY }];   // blocked, then deleted their account
const rules = { twofactor: now - 9 * DAY, prepaid: now - 9 * DAY, contracts: now - 2 * DAY };
const some = (o, k) => Object.fromEntries(k.map(x => [x, o[x]])), shown = o => Object.entries(o).map(([k, v]) => `${k} → ${v === null ? 'general' : v}`).join(', ');
const change = (o, c, text, p) => { const k = Object.keys(c).filter(x => o[x] !== c[x]); if (!k.length) return; log(text + shown(some(c, k)), p, { o, was: some(o, k), now: some(c, k) }); Object.assign(o, c); };
const named = e => ({ ...e, undo: e.undo ? 1 : 0, about: 'about' in e ? 1 : 0, name: (p => p ? p.own.label || p.name : null)(people.find(p => p.id === e.userId)) }), list = f => events.filter(f).sort((a, b) => b.id - a.id).map(named);
// a day's traffic: mornings, lunch and evenings are busy
const HOURS = [.1, .05, .02, .02, .1, .4, .9, 1, .7, .6, .8, 1.1, 1.2, .9, .8, 1.1, 1.5, 1.8, 1.7, 1.3, .9, .5, .3, .2];
const traffic = []; for (let d = today - 29; d <= today; d++) { const asked = sum(people.flatMap(p => p.usage.filter(u => u.day === d)), 'requests'), here = people.filter(p => p.active.includes(d)).length, last = d === today ? new Date().getUTCHours() : 23;
  for (let h = 0; h <= last; h++) { const w = HOURS[h] / 18 * (.6 + rnd() * .8); for (const [area, n, ms] of [['ai', asked * 1.05, 420], ['sync', here * 46, 38], ['hub', here * 20, 24], ['account', here * 6, 21], ['signin', here * .4, 160]]) { const q = Math.round(n * w); if (q) traffic.push({ day: d, hour: h, area, requests: q, refused: area === 'ai' && rnd() < .05 ? 1 : 0, errors: rnd() < .001 ? 1 : 0, ms: q * ms * (.7 + rnd() * .6) }); } } }
const group = (rows, keys, sums) => { const g = {}; rows.forEach(r => { const k = keys.map(x => r[x]).join('|'), o = g[k] || (g[k] = Object.assign(Object.fromEntries(keys.map(x => [x, r[x]])), Object.fromEntries(sums.map(s => [s, 0])))); sums.forEach(s => { o[s] += r[s]; }); }); return Object.values(g); };
const find = path => people.find(p => p.id === path.split('/')[2]);

export async function api(method, url, body) {
  await new Promise(r => setTimeout(r, 60)); const [path, query] = url.split('?'), q = new URLSearchParams(query), at = method + ' ' + path;
  if (at === 'GET /overview') {
    const days = +q.get('days'), all = people.flatMap(p => p.usage), m = month(now), before = new Date(now); before.setUTCDate(0); const pm = month(before), of = x => { const r = all.filter(u => month(u.day * DAY) === x); return { requests: sum(r, 'requests'), micros: sum(r, 'micros') }; };
    const active = {}; people.forEach(p => p.active.forEach(d => { if (d > today - 2 * days) active[d] = (active[d] || 0) + 1; }));
    const apps = {}; people.forEach(p => p.devices.forEach(d => { apps[d.app] = (apps[d.app] || 0) + 1; }));
    return { now: Date.now(), today, days, month: m, settings: { ...settings }, aiIsOn: settings.aiOn && Date.now() >= settings.pausedUntil, stuck: false, fastModel: FAST, ready: { ai: true, google: true, apple: false }, dbBytes: 38.4e6, problems: 0, held: { n: 0, micros: 0 }, copied: 1840, news: ['person', 'ai', 'error'].map(k => ({ kind: k, n: events.filter(e => e.kind === k && e.at > (+q.get('since') || now)).length })).filter(x => x.n), total: of(m), lastMonth: of(pm),
      usage: group(all.filter(u => u.day > today - 2 * days), ['day', 'model', 'job'], ['requests', 'failed', 'refused', 'tokIn', 'tokOut', 'micros', 'ms']), active: Object.entries(active).map(([d, n]) => ({ day: +d, n })), traffic: group(traffic.filter(t => t.day === today), ['area'], ['requests', 'refused', 'errors', 'ms']), events: list(() => true).slice(0, 12), devices: Object.entries(apps).map(([app, n]) => ({ app, n })).sort((a, b) => b.n - a.n),
      users: people.map(p => { const u = ofMonth(p, m); return { id: p.id, name: p.own.label || p.name, realName: p.name, via: p.via, createdAt: p.createdAt, lastSeen: seen(p), blocked: p.blocked, waiting: p.waiting, memo: p.memo, agreedAt: p.usage.length ? p.createdAt + 12e4 : null, copyAt: p.records ? p.createdAt + 6e4 : null, today: p.fresh ? 0 : sum(p.usage.filter(x => x.day === today), 'requests'), requests: sum(u, 'requests'), micros: sum(u, 'micros'), bonus: p.bonus, own: { ...p.own }, limits: { on: p.own.aiOn !== false, day: p.own.aiDay ?? settings.aiDay, month: (p.own.aiMonth ?? settings.aiMonth) + p.bonus } }; }).sort((a, b) => b.micros - a.micros) };
  }
  if (at === 'GET /traffic') return { hours: group(traffic.filter(t => t.day > today - 28), ['day', 'hour'], ['requests']), days: group(traffic, ['day', 'area'], ['requests', 'refused', 'errors', 'ms']) };
  if (at === 'GET /safety') return { door: [{ day: today - 6, n: 2 }], signin: [{ day: today - 3, n: 1 }], people: { agreed: people.filter(p => p.usage.length).length, notAgreed: people.filter(p => !p.usage.length).length, copies: people.filter(p => p.records).length, hubs: people.filter(p => p.records).length, unused: 0 }, gone: { n: 1 + shut.length, blocked: shut.length, shut }, tidiedAt: now - 5 * 36e5, keep: { counts: 400, traffic: 100, unused: 730, undo: 8 }, origins: ['https://petrosvertz.github.io', 'capacitor://localhost', 'https://localhost'], brakes: true, rules: { ...rules } };
  if (/^\/gone\/[0-9a-f]{16}\/lift$/.test(path)) { const i = shut.findIndex(g => g.id === path.split('/')[2]); if (i < 0) throw new Error('This person is gone.'); shut.splice(i, 1); log('Somebody who was blocked and deleted their account may sign in again'); return { ok: true }; }
  if (at === 'PATCH /rules') { if (body.done) rules[body.id] = Date.now(); else delete rules[body.id]; return { ok: true }; }
  if (/^\/events\/\d+\/undo$/.test(path)) { const e = events.find(x => x.id === +path.split('/')[2]); if (!e || !e.undo) throw new Error('This cannot be undone any more.'); const u = e.undo; if (Object.keys(u.now).some(k => u.o[k] !== u.now[k])) throw new Error('This was changed again later. Undo the newer change first.');
    e.undo = null; change(u.o, u.was, 'Undone. ', people.find(p => p.id === e.userId)); return { ok: true }; }
  if (at === 'GET /events') { const k = q.get('kind'), b = +q.get('before') || 1e9, l = list(e => e.id < b && (!k || e.kind === k)); return { events: l.slice(0, 50), more: l.length > 50 }; }
  if (at === 'POST /check') { await new Promise(r => setTimeout(r, 500)); return { checks: [{ id: 'db', ok: true, ms: 14 }, { id: 'claude', ok: true, ms: 212 }, { id: 'google', ok: true, ms: 48 }] }; }
  if (at === 'GET /alerts') return { key: 'demo', devices: tells.map(d => ({ ...d })) };
  if (at === 'POST /alerts') { tells.push({ id: 'e1e2e3e4e5e6e7e8', name: body.name, at: Date.now() }); return { id: 'e1e2e3e4e5e6e7e8' }; }
  if (path.startsWith('/alerts/')) { tells.splice(tells.findIndex(d => d.id === path.split('/')[2]), 1); return { ok: true }; }
  if (at === 'POST /signout-all') { people.forEach(p => { p.devices = []; }); log('Everybody was signed out'); return { ok: true }; }
  if (at === 'PATCH /settings') { change(settings, body, 'General: '); return { ok: true }; }
  const rep = /^\/events\/(\d+)\/reported$/.exec(path); if (rep) { const e = events.find(x => x.id === +rep[1]); if (method === 'GET') return { what: e.about }; e.about = null; log('Removed a comment that was reported', people.find(p => p.id === e.userId)); return { ok: true }; }
  const p = find(path); if (!p) throw new Error('This person is gone.');
  if (path.endsWith('/signout')) { p.devices = body.device ? p.devices.filter(d => d.id !== body.device) : []; log(body.device ? 'One device was signed out' : 'Signed out everywhere', p); }
  else if (path.endsWith('/extra')) { if (body.today) { p.fresh = true; log('Got a fresh day of AI requests', p); } if (body.bonus) { p.bonus += body.bonus; log(`Got $${(body.bonus / 1e6).toFixed(2)} more for this month`, p); } }
  else if (path.endsWith('/data')) return { about: 'Made-up data', account: { id: p.id, name: p.name } };
  else if (method === 'GET') return { usage: p.usage.filter(u => u.day > today - 91), devices: p.devices, records: p.records, chars: p.records * 410, active: p.active.filter(d => d > today - 91), events: list(e => e.userId === p.id).slice(0, 20), hub: p.records ? { name: p.name.split(' ')[0], friends: 3, posts: 7 } : null };
  else if (method === 'DELETE') { people.splice(people.indexOf(p), 1); log('An account was deleted'); }
  else { const mine = ['aiOn', 'aiDay', 'aiMonth', 'label'].filter(k => k in body), rest = ['memo', 'blocked'].filter(k => k in body); if ('aiOn' in body && p.waiting) { p.waiting = false; p.own.aiOn = body.aiOn; log(body.aiOn === false ? 'AI → off' : 'You said OK to the AI', p); } else change(p.own, some(body, mine), '', p); change(p, some(body, rest), '', p); }
  return { ok: true };
}
