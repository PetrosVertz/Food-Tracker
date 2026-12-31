// The control room's pages. Everything comes from /control/api (server/src/control.js), or from demo.js when the address ends in ?demo.
import { $, ago, ask, bars, btn, calendar, card, choose, count, day, download, el, headed, heat, icon, keep, kept, meter, money, none, plural, ranked, saveFile, secs, share, size, spark, state, table, tile, tip, toast, toggle, total, versus, when } from './kit.js';

const DEMO = new URLSearchParams(location.search).has('demo'), FREE = { requests: 100000, db: 500e6 };
const demo = DEMO && await import('./demo.js');
let key = null, data = null, page = null, days = [7, 30, 90].includes(+kept('days')) ? +kept('days') : 30;
try { key = sessionStorage.getItem('control.key') || kept('key'); } catch {}

const JOBS = { 'coach-food': 'Food Coach, Talking', 'food-coach': 'Food Coach, Logging', 'coach-gym': 'Gym Coach', 'coach-gym-live': 'Gym Coach in a Workout', 'coach-exam': 'Coach Exam', coachkw: 'Coach Word Helper', 'scan-photo': 'Scanner Photos', 'food-suggest': 'Meal Suggestions', 'food-meal': 'Meals From Text', 'food-web': 'Food Look-Up', 'food-coach-photo': 'Food Photos', fridge: 'Kitchen Helper', 'ai-test': 'AI Test', other: 'Everything Else' };
const AREAS = { ai: 'AI', sync: 'Online Copy', hub: 'Social Hub', account: 'Account', signin: 'Sign-In', door: 'Control Room Password' };
const MODELS = { 'claude-haiku-5-5': 'Haiku 5.5 (Fast)', 'claude-sonnet-5-5': 'Sonnet 5.5 (Smart)', 'claude-sonnet-5-6': 'Sonnet 5.6 (Smart)' };
const ERR = { wrong_password: 'That password is not right.', control_off: 'The control room has no password yet. Set CONTROL_KEY (20 letters or more) and deploy again.', bad_value: 'One of the numbers is not allowed.', no_user: 'This person is gone.', changed_since: 'This was changed again later. Undo the newer change first.', no_undo: 'This cannot be undone any more.', slow_down: 'Too many requests. Wait a minute, then try again.', many_devices: 'Ten devices get messages already. Stop one of them first.', not_told: 'The first message could not be delivered, so this device is not on the list. Try again in a minute.' };

async function api(method, path, body) {
  if (demo) return demo.api(method, path, body);
  let r; try { r = await fetch('/control/api' + path, { method, headers: { authorization: 'Bearer ' + encodeURIComponent(key) }, body: body && JSON.stringify(body) }); } catch { throw new Error('The server could not be reached.'); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const code = j.error && j.error.code;
  if (code === 'wrong_password' || code === 'control_off') signOut();
  if (code === 'day_used') throw new Error(`Today's free amount of the server is used up. It comes back at ${zone()}, by itself.`);
  throw new Error(ERR[code] || 'Something went wrong (' + (code || r.status) + ').');
}
/** changes something, then shows the new state. → did it work */
async function act(method, path, body, said) {
  try { await api(method, path, body); await load(); toast(said || 'Saved'); return true; } catch (e) { toast(e.message, true); return false; }
}
const set = (body, said) => act('PATCH', '/settings', body, said);
/** what the owner changed in a form since it was filled: the other boxes may be old by now, so they are not sent */
const changed = (now, shown) => Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== shown[k]));

// ---------- what the numbers mean ----------
const nameOf = u => u.name || 'Person ' + u.id.slice(0, 4), micros = v => Math.round(v * 1e6), DAY = 864e5;
const person = id => data.users.find(u => u.id === id);
const fast = m => m === data.fastModel;
const zone = () => { const d = new Date(Math.floor(Date.now() / DAY) * DAY); return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };   // when a new (UTC) day starts on this clock
function stateOf(u) {
  if (u.blocked) return ['Blocked', 'bad', 'blocked'];
  if (u.waiting) return ['Waits for your OK', 'warn', 'waiting'];
  if (!u.limits.on) return ['AI off', 'bad', 'off'];
  if (u.micros >= u.limits.month) return ['Month limit reached', 'bad', 'limit'];
  if (u.today >= u.limits.day) return ['Day limit reached', 'warn', 'limit'];
  return ['OK', 'good', 'ok'];
}
/** one entry per day of the period; back = 1 gives the period before */
function perDay(rows, n, back = 0) {
  const by = {}; rows.forEach(r => (by[r.day] || (by[r.day] = [])).push(r));
  return Array.from({ length: n }, (_, i) => { const d = data.today - n * (back + 1) + 1 + i; return { day: d, rows: by[d] || [] }; });
}
const inPeriod = (rows, back = 0) => rows.filter(r => r.day > data.today - days * (back + 1) && r.day <= data.today - days * back);
function groups(rows, k, names) {
  const g = {}; rows.forEach(r => { const o = g[r[k]] || (g[r[k]] = { id: r[k], name: names[r[k]] || r[k], requests: 0, failed: 0, refused: 0, micros: 0, ms: 0 }); ['requests', 'failed', 'refused', 'micros', 'ms'].forEach(f => { o[f] += r[f]; }); });
  return Object.values(g).sort((a, b) => b.micros - a.micros || b.requests - a.requests);
}
/** the month's cost if the last 7 days go on like this */
function forecast() {
  const d = new Date(data.now), left = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - data.now) / DAY;
  const week = total(data.usage.filter(r => r.day < data.today && r.day >= data.today - 7), 'micros') / 7;
  return data.total.micros + week * left;
}
const costChart = (rows, n) => bars(perDay(rows, n).map(d => { const a = total(d.rows.filter(r => fast(r.model)), 'micros'), b = total(d.rows, 'micros') - a, q = total(d.rows, 'requests');
  return { day: d.day, parts: [a, b], tip: [{ c: 's1', t: 'Fast model ' + money(a) }, { c: 's2', t: 'Smart models ' + money(b) }, plural(q, 'request')] }; }), { show: money, label: 'AI cost per day', names: ['Fast Model', 'Smart Models'] });
const period = () => choose([[7, '7 Days'], [30, '30 Days'], [90, '90 Days']], days, v => { days = v; keep('days', v); reload(); }, 'Period');

/** what needs the owner's eyes: [kind, title, text, button, what it does] */
function alerts() {
  const s = data.settings, a = [], t = data.total.micros, f = forecast(), add = (...x) => a.push(x), errors = total(data.traffic, 'errors');
  const today = data.usage.filter(r => r.day === data.today), asked = total(today, 'requests'), failed = total(today, 'failed'), cost = total(today, 'micros'), usual = total(data.usage.filter(r => r.day < data.today && r.day >= data.today - 7), 'micros') / 7;
  const wait = data.users.filter(u => u.waiting && !u.blocked), full = data.users.filter(u => stateOf(u)[2] === 'limit'), door = data.traffic.find(x => x.area === 'door');
  if (data.stuck) add('bad', data.stuck === 'used' ? "Today's free amount of the database is used up" : 'The database takes no changes right now', `${data.stuck === 'used' ? `It comes back at ${zone()}, by itself. Until then` : 'As long as that lasts,'} nobody can sign in or use the AI, and nothing more is spent.`, 'Open Server', () => go('server'));
  if (!data.ready.ai) add('bad', 'The shared AI has no key', 'Add ANTHROPIC_API_KEY to the GitHub secrets, then run the deploy again.');
  if (!data.ready.google && !data.ready.apple) add('bad', 'Nobody can sign in yet', 'Add GOOGLE_CLIENT_IDS to the GitHub variables, then run the deploy again.');
  if (!s.aiOn) add('bad', 'The AI is off for everybody', 'It stays off until you switch it on.', 'Switch AI On', () => set({ aiOn: true }, 'The AI is on'));
  else if (!data.aiIsOn) add('warn', 'The AI is paused', `It comes back by itself on ${when(s.pausedUntil)}.`, 'End Pause', () => set({ pausedUntil: 0 }, 'The AI is on'));
  for (const u of wait) add('warn', `${nameOf(u)} waits for your OK`, 'They have an account, but no AI yet.', 'Allow the AI', () => act('PATCH', '/users/' + u.id, { aiOn: null }, `${nameOf(u)} can use the AI`));
  if (t >= s.aiTotal) add('bad', "This month's AI budget is used up", `${money(t)} of ${money(s.aiTotal)}. Nobody gets AI answers until the 1st, or until you raise it.`, 'Change Budget', () => go('settings'));
  else if (t >= s.aiTotal * .8) add('warn', `${share(t, s.aiTotal)} of this month's AI budget is used`, s.saverAt && t >= s.aiTotal * s.saverAt / 100 ? 'The budget saver is on: everybody gets the fast model.' : `${money(s.aiTotal - t)} is left.`, 'Change Budget', () => go('settings'));
  else if (f > s.aiTotal) add('warn', 'The AI budget may run out this month', `At this pace the month costs ${money(f)}. The budget is ${money(s.aiTotal)}.`, 'Change Budget', () => go('settings'));
  if (s.aiDayTotal && cost >= s.aiDayTotal) add('bad', "Today's AI budget is used up", `${money(cost)} of ${money(s.aiDayTotal)}. AI answers come back at ${zone()}, or when you raise it.`, 'Change Budget', () => go('settings'));
  else if (cost > 1e5 && cost > usual * 3) add('warn', 'The AI costs much more than usual today', `${money(cost)} so far. A usual day costs ${money(usual)}.`, 'See Why', () => go('ai'));
  if (asked >= 5 && failed / asked > .1) add('bad', 'Many AI answers fail today', `${count(failed)} of ${count(asked)} failed.`, 'See Problems', () => go('activity/ai'));
  if (data.problems) add('bad', `${plural(data.problems, 'server problem')} in the last 24 hours`, 'The list says what went wrong.', 'See Problems', () => go('activity/error'));
  else if (errors) add('warn', `${plural(errors, 'request')} failed on the server today`, 'If this goes on, run a check.', 'Open Server', () => go('server'));
  if (full.length) add('warn', full.length === 1 ? `${nameOf(full[0])} reached a limit` : `${count(full.length)} people reached a limit`, 'They get AI answers again when the day or the month is over.', full.length === 1 ? 'Open' : 'Show Them', () => go(full.length === 1 ? 'person/' + full[0].id : 'people/limit'));
  if (total(data.traffic, 'requests') > FREE.requests * .7) add('bad', "Close to today's free limit", `${count(total(data.traffic, 'requests'))} of ${count(FREE.requests)} requests are used. After that the server rests until ${zone()}.`, 'Open Server', () => go('server'));
  if (data.dbBytes > FREE.db * .8) add('bad', 'The free database is almost full', `${size(data.dbBytes)} of 500 MB.`, 'Open Server', () => go('server'));
  if (data.users.length >= s.maxUsers) add('warn', 'No room for new people', `All ${count(s.maxUsers)} accounts are taken.`, 'Change', () => go('settings'));
  if (door && door.refused >= 5) add('warn', 'Somebody tries passwords here', `${plural(door.refused, 'wrong password')} today. Yours is long, so guessing it will not work.`);
  return a.sort((x, y) => (y[0] === 'bad') - (x[0] === 'bad'));
}
const alertList = list => list.length ? el('ul', { className: 'alerts' }, list.map(([kind, title, text, label, run]) => el('li', { className: kind }, icon(kind, 22), el('div', {}, el('b', { textContent: title }), el('span', { textContent: text })), label && btn(label, run))))
  : el('p', { className: 'allgood' }, icon('good', 22), 'Everything is fine.');
const undoBtn = e => { const b = btn('Undo', () => act('POST', `/events/${e.id}/undo`, {}, 'Undone'), 'small'); b.setAttribute('aria-label', 'Undo: ' + e.text); return b; };
// what somebody reported in the Social Hub, as it is there now
async function seeReport(e) {
  let w; try { w = (await api('GET', `/events/${e.id}/reported`)).what; } catch (x) { return toast(x.message, true); }
  if (!w) return ask({ title: 'It Is Gone Already', text: 'Whoever wrote it, or you, deleted it.' });
  const words = [el('b', { textContent: `${w.by}, ${when(w.at)}` }), w.title && el('span', { textContent: `Workout: ${w.title}` + (w.exercises.length ? ` (${w.exercises.slice(0, 8).join(', ')})` : '') }), el('span', { textContent: w.text ? `“${w.text}”` : 'No words with it.' })].filter(Boolean), pic = w.img && el('img', { src: 'data:image/jpeg;base64,' + w.img, alt: 'The photo that was reported' });
  if (await ask({ title: w.kind === 'post' ? 'A Reported Post' : 'A Reported Comment', text: 'Removing it takes it away for everybody and cannot be undone. The person stays; block them on their own page.', ok: 'Remove It', danger: true, fields: [el('div', { className: 'reported' }, ...words, pic || null)] })) act('DELETE', `/events/${e.id}/reported`, null, 'Removed');
}
const lookBtn = e => { const b = btn('Look', () => seeReport(e), 'small'); b.setAttribute('aria-label', 'Look: ' + e.text); return b; };
const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const eventRow = (e, who = true, show = when) => el('li', { className: e.kind }, el('i', { className: 'mark' }), el('div', {}, who && e.userId && person(e.userId) ? btn(e.name || 'Person ' + e.userId.slice(0, 4), () => go('person/' + e.userId), 'link') : null, el('span', { textContent: (e.userId && who && person(e.userId) ? ' ' : '') + e.text })), e.undo ? undoBtn(e) : e.about ? lookBtn(e) : null, el('time', { textContent: show(e.at) }));
const eventList = (list, who, show) => list.length ? el('ul', { className: 'events' }, list.map(e => eventRow(e, who, show))) : none('Nothing yet.');

// ---------- buttons used in several places ----------
const backTo = (text, id) => { const b = btn('', () => go(id), 'small back'); b.append(icon('back', 18), text); return b; };
async function pauseAI() {
  const now = new Date(), tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1); tomorrow.setHours(8, 0, 0, 0); let until = Date.now() + 36e5;
  const pick = choose([['1', '1 Hour'], ['8', '8 Hours'], ['t', 'Until Tomorrow 08:00'], ['x', 'Until I Switch It On']], '1', v => { until = v === 'x' ? 0 : v === 't' ? +tomorrow : Date.now() + v * 36e5; }, 'How long');
  if (await ask({ title: 'Pause the AI for Everybody?', text: 'The app keeps working. Only AI answers stop. People with their own key are not affected.', ok: 'Pause AI', fields: [pick] })) set(until ? { pausedUntil: until } : { aiOn: false }, 'The AI is paused');
}
const resumeAI = () => set({ aiOn: true, pausedUntil: 0 }, 'The AI is on');
async function writeNotice() {
  const s = data.settings, a = el('textarea', { maxLength: 300, rows: 3, value: s.notice }), b = el('textarea', { maxLength: 300, rows: 3, value: s.noticeEl });
  if (await ask({ title: 'Message to Everybody', text: 'Signed-in people see it once in the app. Leave both empty to remove it.', ok: 'Save Message', fields: [el('label', {}, 'English', a), el('label', {}, 'Greek', b)] })) set({ notice: a.value.trim(), noticeEl: b.value.trim() }, a.value.trim() || b.value.trim() ? 'The message is out' : 'The message is removed');
}
async function signOutAll() { if (await ask({ title: 'Sign Everybody Out?', text: 'Everybody has to sign in again on every device. Nothing they saved is lost.', ok: 'Sign Everybody Out', danger: true, word: 'EVERYBODY' })) act('POST', '/signout-all', {}, 'Everybody is signed out'); }
const savePeople = () => download('food-track-people', ['Name', 'State', 'Joined', 'Last Seen', 'AI Requests This Month', 'AI Cost This Month ($)', 'Month Limit ($)', 'Day Limit', 'Note'], data.users.map(u => [nameOf(u), stateOf(u)[0], new Date(u.createdAt).toISOString().slice(0, 10), u.lastSeen ? new Date(u.lastSeen).toISOString().slice(0, 10) : '', u.requests, (u.micros / 1e6).toFixed(4), (u.limits.month / 1e6).toFixed(2), u.limits.day, u.memo || '']));
const saveUsage = () => download('food-track-ai-use', ['Day', 'Helper', 'Model', 'Requests', 'Failed', 'Stopped by a Limit', 'Tokens In', 'Tokens Out', 'Cost ($)'], inPeriod(data.usage).map(r => [new Date(r.day * DAY).toISOString().slice(0, 10), JOBS[r.job] || r.job, MODELS[r.model] || r.model, r.requests, r.failed, r.refused, r.tokIn, r.tokOut, (r.micros / 1e6).toFixed(6)]));

// ---------- messages to this device: sw.js shows them, server/src/alerts.js sends them ----------
const CAN_TELL = DEMO || ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); let told = DEMO ? null : kept('tell');   // this device's number on the server's list
const setTold = id => { told = id; if (!DEMO) keep('tell', id || undefined); };
const deviceName = () => (['iPhone', 'iPad', 'Android', 'Macintosh', 'Windows'].find(n => navigator.userAgent.includes(n)) || 'Computer').replace('Macintosh', 'Mac');
async function subscribe() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('This device does not allow messages from this page. Allow them in its settings, then try again.');
  const { key: open } = await api('GET', '/alerts'); await navigator.serviceWorker.register('sw.js'); const push = (await navigator.serviceWorker.ready).pushManager, old = await push.getSubscription(); if (old) await old.unsubscribe();
  try { return (await push.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(open.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) })).toJSON(); } catch { throw new Error('This browser could not set up messages. Try again, or use another browser.'); }
}
async function tellHere(on) {
  if (on) { const s = DEMO ? { endpoint: 'demo', keys: {} } : await subscribe(); setTold((await api('POST', '/alerts', { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, name: deviceName() })).id); return; }
  await api('DELETE', '/alerts/' + told); setTold(null); if (!DEMO) { const r = await navigator.serviceWorker.getRegistration(), s = r && await r.pushManager.getSubscription(); if (s) await s.unsubscribe(); }
}
/** the part of Settings about it; draws itself again after every change */
async function drawTell(box) {
  let list; try { list = (await api('GET', '/alerts')).devices; } catch (e) { box.replaceChildren(none(e.message)); return; }
  const others = list.filter(d => d.id !== told), run = async (f, said) => { try { await f(); toast(said); } catch (e) { toast(e.message, true); } drawTell(box); };
  box.replaceChildren(...[CAN_TELL ? toggle('Tell Me on This Device', 'You get the first message right away', list.some(d => d.id === told), (on, i) => { i.disabled = true; run(() => tellHere(on), on ? 'This device gets messages now' : 'No more messages here'); })
    : el('p', { className: 'sub', textContent: 'This browser cannot do it. On an iPhone: tap Share, then Add to Home Screen, and open the control room from there.' }),
  others.length > 0 && el('ul', { className: 'plain' }, others.map(d => el('li', {}, el('div', {}, el('b', { textContent: d.name }), el('small', { textContent: 'gets messages since ' + day(Math.floor(d.at / DAY)) })), btn('Stop', () => run(() => api('DELETE', '/alerts/' + d.id), 'That device gets no more messages'), 'small'))))].filter(Boolean));
}

// ---------- since the last visit: a visit ends when this page was not looked at for half an hour ----------
let since = +kept('since') || 0;
function visit() { const last = +kept('last') || 0; if (last && Date.now() - last > 18e5) { since = last; keep('since', last); keep('sinceCost', kept('cost') || ''); } keep('last', Date.now()); if (DEMO) since = Date.now() - 2 * DAY; }
function sinceCard() {
  if (!since) return null; const n = k => (data.news.find(x => x.kind === k) || {}).n || 0, came = data.users.filter(u => u.createdAt > since), used = data.users.filter(u => u.lastSeen > since).length, [m, c] = (kept('sinceCost') || '').split('|'), cost = !DEMO && m === data.month ? data.total.micros - c : null;
  const bad = n('error') + n('ai'); if (!came.length && !used && !bad && !cost) return null;
  return card('Since Your Last Visit', `${when(since)}, ${ago(since, Date.now())}.`, el('div', { className: 'tiles flat' }, tile('New people', count(came.length), came.slice(0, 3).map(nameOf).join(', ') || 'nobody'), tile('Used the app', count(used), 'people'), cost === null ? null : tile('AI cost', money(Math.max(0, cost)), 'since then'),
    tile('Problems', count(bad), bad ? '' : 'none', bad ? btn('See Them', () => go(n('error') ? 'activity/error' : 'activity/ai'), 'small') : null)));
}

// ---------- the pages: each gives { title, draw() → what is on it }. draw runs again after every refresh ----------
const PAGES = {
  overview: { title: 'Overview', icon: 'home', draw() {
    const d = data, s = d.settings, act7 = d.users.filter(u => d.now - u.lastSeen < 7 * DAY).length, act1 = (d.active.find(x => x.day === d.today) || {}).n || 0, f = forecast(), mine = inPeriod(d.usage), today = d.usage.filter(r => r.day === d.today);
    const activeDays = perDay(d.active, days).map(x => ({ day: x.day, n: total(x.rows, 'n') })), newOnes = d.users.filter(u => u.createdAt / DAY > d.today - days).length, served = total(d.traffic, 'requests');
    const list = alerts();
    return [
      headed(card('Needs Your Attention', null, alertList(list)), list.length ? el('span', { className: 'badge', textContent: list.length }) : null),
      sinceCard(),
      el('div', { className: 'tiles' },
        tile('AI cost this month', money(d.total.micros), `of ${money(s.aiTotal)}. At this pace ${money(f)} by the end`, meter(d.total.micros, s.aiTotal, "This month's AI budget")),
        tile('People', count(d.users.length), `${count(newOnes)} new in ${days} days, ${count(s.maxUsers - d.users.length)} places left`),
        tile('Active today', count(act1), `${count(act7)} in the last 7 days`, spark(activeDays.map(x => x.n), `Active people per day, last ${days} days`)),
        tile('AI requests today', count(total(today, 'requests')), total(today, 'failed') ? `${count(total(today, 'failed'))} failed` : 'none failed', spark(perDay(d.usage, days).map(x => total(x.rows, 'requests')), `AI requests per day, last ${days} days`))),
      headed(card('AI Cost per Day', [versus(total(mine, 'micros'), total(inPeriod(d.usage, 1), 'micros'), days), `${money(total(mine, 'micros'))} in ${days} days`].filter(Boolean).reverse().join(', ') + '.', costChart(d.usage, days)), period()),
      el('div', { className: 'two' },
        card('Quick Controls', 'They work at once, for everybody.',
          toggle('Shared AI', !d.ready.ai ? 'It has no key yet' : d.aiIsOn ? 'On' : s.aiOn ? 'Paused until ' + when(s.pausedUntil) : 'Off until you switch it on', d.aiIsOn, (on, i) => { i.checked = d.aiIsOn; on ? resumeAI() : pauseAI(); }),
          toggle('Smart Models', 'Better answers for hard questions, about 20 times the price', s.smart, on => set({ smart: on })),
          toggle('New Accounts', 'New people can sign in', s.signups, on => set({ signups: on })),
          toggle('Ask Me First', 'New people get the AI only after your OK', s.aiNeedsOk, on => set({ aiNeedsOk: on })),
          el('div', { className: 'row' }, btn(s.notice || s.noticeEl ? 'Change the Message to Everybody' : 'Write to Everybody', writeNotice))),
        card('Who Uses the AI Most', 'Cost this month.', ranked(d.users.filter(u => u.micros).slice(0, 6).map(u => ({ name: nameOf(u), v: u.micros, text: money(u.micros), onclick: () => go('person/' + u.id) })))),
        card('What the AI Is Used For', `Cost in the last ${days} days.`, ranked(groups(mine, 'job', JOBS).slice(0, 6).map(g => ({ name: g.name, v: g.micros, text: money(g.micros) })))),
        headed(card('Latest', null, eventList(d.events.slice(0, 7))), btn('See All', () => go('activity'), 'small'))),
      card('Active People per Day', 'Everybody who opened the app signed in.', bars(activeDays.map(x => ({ day: x.day, parts: [x.n], tip: [plural(x.n, 'person', 'people')] })), { show: count, whole: true, label: 'Active people per day' })),
      el('p', { className: 'sub', textContent: `The server received ${plural(served, 'request')} today. A new day starts at ${zone()} on your clock.` }),
    ].filter(Boolean);
  } },

  people: { title: 'People', icon: 'people', build(arg) {
    let show = arg || 'all', sort = kept('sort') || 'cost', q = '';
    const quiet = u => data.now - u.lastSeen > 30 * DAY, FILTERS = { all: ['All', () => true], active: ['Active This Week', u => data.now - u.lastSeen < 7 * DAY], waiting: ['Waiting for Your OK', u => u.waiting && !u.blocked], limit: ['At a Limit', u => stateOf(u)[2] === 'limit'], off: ['AI Off', u => stateOf(u)[2] === 'off'], quiet: ['Quiet for a Month', quiet], blocked: ['Blocked', u => u.blocked] };
    const SORTS = { cost: ['Highest AI Cost', (a, b) => b.micros - a.micros], seen: ['Last Seen', (a, b) => b.lastSeen - a.lastSeen], joined: ['Newest', (a, b) => b.createdAt - a.createdAt], name: ['Name', (a, b) => nameOf(a).localeCompare(nameOf(b))] };
    if (!FILTERS[show]) show = 'all'; if (!SORTS[sort]) sort = 'cost';
    const find = el('input', { type: 'search', placeholder: 'Find a person or a note' }), by = el('select', {}, Object.entries(SORTS).map(([v, [t]]) => el('option', { value: v, textContent: t, selected: v === sort }))), chips = el('div', { className: 'chips' }), list = el('div');
    find.setAttribute('aria-label', 'Find a person'); by.setAttribute('aria-label', 'Sort by');
    const draw = () => {
      chips.replaceChildren(choose(Object.entries(FILTERS).map(([v, [t, f]]) => [v, t, data.users.filter(f).length]).filter(x => x[0] === 'all' || x[0] === show || x[2]), show, v => { show = v; draw(); }, 'Show'));
      const rows = data.users.filter(FILTERS[show][1]).filter(u => (nameOf(u) + ' ' + (u.memo || '')).toLowerCase().includes(q)).sort(SORTS[sort][1]);
      list.replaceChildren(rows.length ? el('ul', { className: 'people' }, rows.map(u => { const [t, k] = stateOf(u), b = btn('', () => go('person/' + u.id));
        b.append(el('span', { className: 'who' }, el('b', { textContent: nameOf(u) }), state(t, k), u.memo && el('small', { textContent: u.memo })), el('span', { className: 'use' }, el('span', {}, el('b', { textContent: money(u.micros) }), ` of ${money(u.limits.month)}`), meter(u.micros, u.limits.month, 'AI cost this month')), el('span', { className: 'td' }, `${count(u.today)} of ${count(u.limits.day)}`, el('small', { textContent: 'AI requests today' })), el('span', { className: 'seen' }, ago(u.lastSeen, data.now), el('small', { textContent: 'last seen' })), icon('next', 18)); return el('li', {}, b); })) : none(data.users.length ? 'Nobody fits this.' : 'Nobody has signed in yet.'));
    };
    find.addEventListener('input', () => { q = find.value.trim().toLowerCase(); draw(); }); by.addEventListener('change', () => { sort = by.value; keep('sort', sort); draw(); });
    draw(); return { node: [el('section', { className: 'card' }, el('div', { className: 'bar' }, find, by, btn('Save as File', savePeople)), chips, list)], draw };
  } },

  person: { title: '', parent: 'people', build(id) {
    let more = null; const box = el('div', { className: 'stack' }), form = el('form'); let dirty = false, shown = {};
    const read = () => { const f = form.elements; return { aiOn: f.aiOn.checked ? null : false, aiDay: f.aiDay.value === '' ? null : +f.aiDay.value, aiMonth: f.aiMonth.value === '' ? null : micros(f.aiMonth.value), label: f.label.value.trim() || null, memo: f.memo.value.trim() || null }; };
    const say = (text, bad) => { const m = form.querySelector('.msg'); if (m) { m.textContent = text; m.classList.toggle('bad', !!bad); } };
    // the form is made once and stays where it is; only its values change, so nobody loses the box they are typing in
    const num = (name, label, max, step) => el('label', {}, label, el('input', { type: 'number', name, min: 0, max, step })), sw = toggle('Can Use the AI', null, true); sw.querySelector('[role=switch]').name = 'aiOn';
    form.append(sw, num('aiDay', 'AI requests per day', 100000, 1), num('aiMonth', 'AI cost per month ($)', 1000, .01),
        el('p', { className: 'sub', textContent: 'Leave a box empty to use the general limit.' }), el('label', {}, 'Your own name for them', el('input', { name: 'label', maxLength: 60 }), el('small', { textContent: 'Only you see it here. It is in the copy when they ask for their data, like your note.' })), el('label', {}, 'Your private note', el('textarea', { name: 'memo', maxLength: 500, rows: 2 })),
        el('div', { className: 'row' }, el('button', { className: 'main', textContent: 'Save' }), el('span', { className: 'msg' })));
    const fill = () => { const u = person(id), s = data.settings, f = form.elements, put = (k, v, hint) => { const x = String(v ?? ''); if (f[k].value !== x) f[k].value = x; if (hint) f[k].placeholder = hint; };
      f.aiOn.checked = u.limits.on; put('aiDay', u.own.aiDay, `General: ${s.aiDay}`); put('aiMonth', u.own.aiMonth == null ? null : u.own.aiMonth / 1e6, `General: ${s.aiMonth / 1e6}`); put('label', u.own.label, u.realName || 'No name'); put('memo', u.memo); say(''); shown = read(); };
    const top = el('div', { className: 'stack' }), more1 = el('div', { className: 'stack' }), more2 = el('div', { className: 'stack top' }), end = el('div'), all = [top, el('div', { className: 'two' }, el('div', { className: 'stack top' }, card('Limits and Name', null, form), more1), more2), end];
    form.addEventListener('input', () => { dirty = true; say('Not saved yet'); });
    form.addEventListener('submit', async e => { e.preventDefault(); const c = changed(read(), shown); dirty = false; if (!Object.keys(c).length) { fill(); return; }
      if (!await act('PATCH', '/users/' + id, c)) { dirty = true; say('Not saved', true); } });
    const draw = async first => {
      const u = person(id); if (!u) { box.replaceChildren(card('Not Here', 'This account does not exist any more.', btn('Back to People', () => go('people')))); return; }
      const n = nameOf(u), [t, k] = stateOf(u), P = '/users/' + id, m = more, rows = m ? m.usage : [], use = {}; rows.forEach(r => { use[r.day] = (use[r.day] || 0) + r.requests; }); $('title').textContent = n;
      if (!dirty && first !== 'again') fill();
      const extra = async () => { let v = 250000; const pick = choose([[250000, '$0.25'], [500000, '$0.50'], [1e6, '$1'], [2e6, '$2']], v, x => { v = x; }, 'How much'); if (await ask({ title: `More AI for ${n}?`, text: 'It counts for this month only. Next month the normal limit is back.', ok: 'Give It', fields: [pick] })) act('POST', P + '/extra', { bonus: v }, 'Given'); };
      if (top.parentNode !== box) box.replaceChildren(...all);
      top.replaceChildren(...[
        el('div', { className: 'phead' }, backTo('People', 'people'), state(t, k), el('span', { className: 'sub', textContent: `${u.own.label && u.realName ? `Calls themselves ${u.realName}. ` : ''}Joined ${day(Math.floor(u.createdAt / DAY))} with ${u.via === 'apple' ? 'Apple' : 'Google'}, last seen ${ago(u.lastSeen, data.now)}. ${u.agreedAt ? 'Agreed to the shared AI on ' + when(u.agreedAt) : 'Has not agreed to the shared AI yet'}. ${u.copyAt ? 'Keeps an online copy since ' + when(u.copyAt) : 'Keeps no online copy'}` })),
        u.waiting && !u.blocked && el('section', { className: 'card' }, el('ul', { className: 'alerts' }, el('li', { className: 'warn' }, icon('warn', 22), el('div', {}, el('b', { textContent: 'Waits for your OK' }), el('span', { textContent: 'They can use the app, but not the shared AI.' })), btn('Allow the AI', () => act('PATCH', P, { aiOn: null }, `${n} can use the AI`), 'main'), btn('Not Now', () => act('PATCH', P, { aiOn: false }, 'The AI stays off for them'))))),
        el('div', { className: 'tiles' }, tile('AI cost this month', money(u.micros), `of ${money(u.limits.month)}${u.bonus ? `, with ${money(u.bonus)} extra` : ''}`, meter(u.micros, u.limits.month, 'AI cost this month')), tile('AI requests today', count(u.today), `of ${count(u.limits.day)}`, meter(u.today, u.limits.day, 'AI requests today')),
          tile('Days active', m ? count(m.active.filter(d => d > data.today - 30).length) : '…', 'of the last 30'), tile('Saved on the server', m ? count(m.records) : '…', m ? u.copyAt ? `records, ${size(m.chars)}. You cannot read them here` : 'no online copy' : ''), m && m.hub && tile('Social Hub', count(m.hub.posts), `${m.hub.posts === 1 ? 'post' : 'posts'}, ${plural(m.hub.friends, 'friend')}. Goes by ${m.hub.name}`)),
        el('div', { className: 'row' }, btn('Give a Fresh Day', () => act('POST', P + '/extra', { today: true }, 'Today starts again from 0')), btn('Give Extra This Month', extra), btn(u.blocked ? 'Unblock' : 'Block', async () => { if (u.blocked || await ask({ title: `Block ${n}?`, text: 'The server refuses them until you unblock them. Their data stays.', ok: 'Block', danger: true })) act('PATCH', P, { blocked: !u.blocked }, u.blocked ? 'Unblocked' : 'Blocked'); }))].filter(Boolean));
      more1.replaceChildren(
        card('Devices', null, m ? m.devices.length ? el('ul', { className: 'plain' }, m.devices.map(d => el('li', {}, el('div', {}, el('b', { textContent: appName(d.app) }), el('small', { textContent: `used ${ago(d.usedAt, data.now)}, signed in ${day(Math.floor(d.createdAt / DAY))}` })), btn('Sign Out', () => act('POST', P + '/signout', { device: d.id }, 'That device is signed out'), 'small')))) : none('Not signed in anywhere.') : none('Loading…'), m && m.devices.length > 1 && el('div', { className: 'row' }, btn('Sign Out Everywhere', async () => { if (await ask({ title: `Sign ${n} Out Everywhere?`, text: 'They have to sign in again on every device.', ok: 'Sign Out' })) act('POST', P + '/signout', {}, 'Signed out everywhere'); }))),
        card('History', null, m ? eventList(m.events, false) : none('Loading…')));
      more2.replaceChildren(
        card('AI Cost per Day', 'Last 30 days.', m ? costChart(rows, 30) : none('Loading…')),
        card('Active Days', 'The last 13 weeks. A stronger blue means more AI requests.', m ? calendar(data.today, m.active, use) : none('Loading…')),
        card('What They Use the AI For', 'Cost in the last 90 days. You never see what they ask.', m ? ranked(groups(rows, 'job', JOBS).map(g => ({ name: g.name, v: g.micros, text: `${money(g.micros)}, ${plural(g.requests, 'time')}` }))) : none('Loading…')));
      end.replaceChildren(card('Copy or Delete', 'People can do both themselves in the app, where the file has their food and workouts too; this one only counts them. This is for somebody who writes to you. Deleting removes the account and everything the server keeps about it; it cannot be undone. Only a code without a name stays for a while, so that a block, a limit and this month\'s use still count if they come back.', el('div', { className: 'row' }, btn('Save Their Data as a File', async () => { try { saveFile(`food-track-${id.slice(0, 8)}.json`, JSON.stringify(await api('GET', P + '/data'), null, 2), 'application/json'); toast('Saved'); } catch (e) { toast(e.message, true); } }), btn('Delete Account', async () => { if (await ask({ title: `Delete ${n}?`, text: 'The account and everything the server keeps about it is gone for good.', ok: 'Delete for Good', danger: true, word: 'DELETE' }) && await act('DELETE', P, null, 'The account is deleted')) { dirty = false; go('people'); } }, 'danger'))));
      if (first !== 'again') try { more = await api('GET', P); if (page && page.id === 'person/' + id) draw('again'); } catch (e) { toast(e.message, true); }
    };
    draw(); return { node: [box], draw, busy: () => dirty && !!person(id) };
  } },

  ai: { title: 'AI', icon: 'ai', build() {
    let what = 'cost'; const box = el('div', { className: 'stack' });
    const draw = () => {
      const d = data, s = d.settings, now = inPeriod(d.usage), old = inPeriod(d.usage, 1), q = total(now, 'requests'), c = total(now, 'micros'), bad = total(now, 'failed'), stop = total(now, 'refused'), f = forecast(), per = perDay(d.usage, days);
      const n = new Date(d.now), last = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)), people = d.users.filter(u => u.requests).length;
      const chart = what === 'cost' ? costChart(d.usage, days) : what === 'requests' ? bars(per.map(x => { const a = total(x.rows.filter(r => fast(r.model)), 'requests'), b = total(x.rows, 'requests') - a; return { day: x.day, parts: [a, b], tip: [{ c: 's1', t: `Fast model ${count(a)}` }, { c: 's2', t: `Smart models ${count(b)}` }] }; }), { show: count, whole: true, label: 'AI requests per day', names: ['Fast Model', 'Smart Models'] })
        : bars(per.map(x => { const a = total(x.rows, 'failed'), b = total(x.rows, 'refused'); return { day: x.day, parts: [a, b], tip: [{ c: 's1', t: `${count(a)} failed` }, { c: 's2', t: `${count(b)} stopped by a limit` }] }; }), { show: count, whole: true, label: 'AI requests without an answer', names: ['Failed', 'Stopped by a Limit'] });
      const by = (title, sub, k, names) => card(title, sub, groups(now, k, names).length ? table([['Name'], ['Cost', 1], ['Share', 1], ['Requests', 1], ['Average Time', 1], ['Failed', 1]], groups(now, k, names).map(g => [g.name, money(g.micros), share(g.micros, c), count(g.requests), g.requests ? secs(g.ms / g.requests) : '', g.failed ? count(g.failed) : '0'])) : none('Nothing yet.'));
      box.replaceChildren(
        card('Budget of This Month', null, el('p', { className: 'big' }, el('b', { textContent: money(d.total.micros) }), ` of ${money(s.aiTotal)}`), meter(d.total.micros, s.aiTotal, "This month's AI budget"),
          el('p', { className: 'sub', textContent: `At this pace: ${money(f)} by ${last.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}. Last month: ${money(d.lastMonth.micros)}. ${people ? `Per person who used it this month: ${money(d.total.micros / people)}.` : ''}` }),
          el('p', { className: 'sub', textContent: !s.saverAt ? 'The budget saver is off.' : d.total.micros >= s.aiTotal * s.saverAt / 100 ? 'The budget saver is working: everybody gets the fast model.' : `The budget saver starts at ${money(s.aiTotal * s.saverAt / 100)}: from there everybody gets the fast model.` }),
          el('p', { className: 'sub', textContent: (s.aiDayTotal ? `The most a single day can cost is ${money(s.aiDayTotal)}.` : 'There is no limit for a single day.') + (d.held.n ? ` ${plural(d.held.n, 'answer')} being written right now, ${money(d.held.micros)} set aside.` : '') }),
          el('div', { className: 'row' }, d.aiIsOn ? btn('Pause AI', pauseAI) : btn('Switch AI On', resumeAI, 'main'), btn('Change Limits', () => go('settings')))),
        el('div', { className: 'bar end' }, period()),
        el('div', { className: 'tiles' }, tile('Cost', money(c), versus(c, total(old, 'micros'), days)), tile('Requests', count(q), versus(q, total(old, 'requests'), days)), tile('Average request', q ? money(c / q) : money(0), q ? `${secs(total(now, 'ms') / q)} until the answer is complete` : ''), tile('Failed', share(bad, q), `${count(bad)} of ${count(q)} requests`), tile('Stopped by a limit', count(stop), 'they cost nothing')),
        headed(card('Per Day', null, chart), choose([['cost', 'Cost'], ['requests', 'Requests'], ['problems', 'Problems']], what, v => { what = v; draw(); }, 'Show')),
        by('By Helper', `Which part of the app asked, last ${days} days.`, 'job', JOBS), by('By Model', `Last ${days} days.`, 'model', MODELS),
        el('details', { className: 'card' }, el('summary', { textContent: 'Every Day as a Table' }), table([['Day'], ['Cost', 1], ['Requests', 1], ['Failed', 1], ['Stopped', 1], ['Tokens In', 1], ['Tokens Out', 1]], [...per].reverse().filter(x => x.rows.length).map(x => [day(x.day), money(total(x.rows, 'micros')), count(total(x.rows, 'requests')), count(total(x.rows, 'failed')), count(total(x.rows, 'refused')), count(total(x.rows, 'tokIn')), count(total(x.rows, 'tokOut'))])), el('div', { className: 'row' }, btn('Save as File', saveUsage))));
    };
    draw(); return { node: [box], draw };
  } },

  activity: { title: 'Activity', icon: 'activity', build(arg) {
    const KIND = [['', 'Everything'], ['error', 'Server Problems'], ['ai', 'AI'], ['person', 'People'], ['control', 'Your Changes']]; let kind = KIND.some(k => k[0] === arg) ? arg : '', list = [], more = false; const box = el('div');
    const show = () => { const by = {}; list.forEach(e => { const k = new Date(e.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); (by[k] || (by[k] = [])).push(e); });
      box.replaceChildren(...(list.length ? Object.entries(by).map(([d, es]) => el('div', {}, el('h3', { textContent: d }), eventList(es, true, clock))) : [none(kind === 'error' ? 'No server problems. Good.' : 'Nothing yet.')]), ...(more ? [el('div', { className: 'row' }, btn('Show Older', () => get(list[list.length - 1].id)))] : [])); };
    const get = async before => { try { const r = await api('GET', `/events?kind=${kind}${before ? '&before=' + before : ''}`); list = before ? [...list, ...r.events] : r.events; more = r.more; show(); } catch (e) { toast(e.message, true); } };
    get(); return { node: [card(null, null, el('div', { className: 'chips' }, choose(KIND, kind, v => { kind = v; get(); }, 'Show')), box)], draw: () => { if (list.length <= 50) get(); } };
  } },

  server: { title: 'Server', icon: 'server', build() {
    const checks = el('div'), busy = el('div', {}, none('Loading…')), perDayBox = el('div', {}, none('Loading…')), top = el('div', { className: 'stack' });
    const NAMES = { db: ['Database', 'Reads and writes'], claude: ['Shared AI Key', 'Claude accepts it'], google: ['Google Sign-In', 'Google answers'] };
    const run = async b => { b.disabled = true; checks.replaceChildren(none('Checking…'));
      try { const r = await api('POST', '/check', {}); checks.replaceChildren(el('ul', { className: 'plain' }, r.checks.map(c => el('li', {}, el('div', {}, el('b', { textContent: NAMES[c.id][0] }), el('small', { textContent: c.ok ? `${NAMES[c.id][1]}, ${secs(c.ms)}` : c.said === 'off' ? 'Not set up yet' : 'It says: ' + c.said })), state(c.ok ? 'Works' : c.said === 'off' ? 'Not set up' : 'Problem', c.ok ? 'good' : c.said === 'off' ? 'warn' : 'bad'))))); }
      catch (e) { checks.replaceChildren(none(e.message)); } b.disabled = false; };
    const draw = async () => {
      const d = data, q = total(d.traffic, 'requests'), here = d.devices.length ? total(d.devices, 'n') : 0;
      top.replaceChildren(
        el('div', { className: 'tiles' }, tile('Requests today', count(q), `of ${count(FREE.requests)} free. Starts again at ${zone()}`, meter(q, FREE.requests, "Today's free requests")), tile('Copied online today', count(d.copied), d.settings.syncOn ? `changes, of ${count(d.settings.syncDay)} for everybody` : 'the online copy is off', meter(d.copied, d.settings.syncDay || 1, 'Changes copied today')), tile('Database', size(d.dbBytes), 'of 500 MB free', meter(d.dbBytes, FREE.db, 'Free database space')), tile('Accounts', count(d.users.length), `of ${count(d.settings.maxUsers)} you allow`, meter(d.users.length, d.settings.maxUsers, 'Accounts')), tile('Signed-in devices', count(here), `${plural(d.devices.length, 'app version')}`)),
        el('div', { className: 'two' },
          card('Set Up', 'Change these in GitHub, then run the deploy again.', el('ul', { className: 'plain' }, [['Shared AI key', d.ready.ai], ['Google sign-in', d.ready.google], ['Apple sign-in', d.ready.apple]].map(([t, on]) => el('li', {}, t, state(on ? 'Set' : 'Not set', on ? 'good' : 'warn'))))),
          card('App Versions', 'On signed-in devices.', ranked(d.devices.map(x => ({ name: appName(x.app), v: x.n, text: plural(x.n, 'device') }))))),
        card('Today by Part', null, d.traffic.length ? table([['Part'], ['Requests', 1], ['Refused', 1], ['Errors', 1], ['Average Time', 1]], d.traffic.map(t => [AREAS[t.area] || t.area, count(t.requests), count(t.refused), count(t.errors), secs(t.ms / t.requests)])) : none('Nothing yet today.'), el('p', { className: 'sub', textContent: 'Refused means signed out, over a limit or not allowed. Errors are the server\'s own.' })));
      try { const r = await api('GET', '/traffic'), v = Array.from({ length: 7 }, () => Array(24).fill(0)); r.hours.forEach(h => { const t = new Date((h.day * 24 + h.hour) * 3600e3); v[(t.getDay() + 6) % 7][t.getHours()] += h.requests; }); busy.replaceChildren(heat(v, 'Requests by weekday and hour'));
        perDayBox.replaceChildren(bars(perDay(r.days, 30).map(x => ({ day: x.day, parts: [total(x.rows, 'requests')], tip: [plural(total(x.rows, 'requests'), 'request'), ...x.rows.map(y => `${AREAS[y.area] || y.area}: ${count(y.requests)}`), ...(total(x.rows, 'errors') ? [plural(total(x.rows, 'errors'), 'error')] : [])] })), { show: count, whole: true, label: 'Requests per day' })); }
      catch (e) { busy.replaceChildren(none(e.message)); }
    };
    draw(); return { node: [headed(card('Is Everything Working?', 'Asks the database, Claude and Google right now. It costs nothing.', checks), btn('Run a Check', e => run(e.currentTarget), 'main')), top, card('Requests per Day', 'Last 30 days.', perDayBox), card('When People Use the App', 'The last 4 weeks, on your clock.', busy)], draw };
  } },

  safety: { title: 'Safety', icon: 'safety', build() {
    const box = el('div', { className: 'stack' }); let s = null;
    const line = (title, text, word, kind, button) => el('li', {}, el('div', {}, el('b', { textContent: title }), el('small', { textContent: text })), state(word, kind), button);
    const sum30 = rows => total(rows, 'n'), of = (rows, d) => total(rows.filter(r => r.day === d), 'n');
    const draw = async first => {
      if (first !== 'again') { try { s = await api('GET', '/safety'); } catch (e) { if (!s) box.replaceChildren(none(e.message)); toast(e.message, true); return; } if (!box.isConnected) return; }
      const d = data, set0 = d.settings, night = s.tidiedAt && Date.now() - s.tidiedAt < 2 * DAY, today = of(s.door, d.today), open = RULES.filter(r => !s.rules[r[0]]).length;
      box.replaceChildren(
        card('Is Everything Locked?', 'What protects the server, right now.', el('ul', { className: 'plain' },
          line('Brakes', 'They slow down password guessing and floods, before anything is written into the database.', s.brakes ? 'On' : 'Off', s.brakes ? 'good' : 'bad'),
          line('Your password', !sum30(s.door) ? 'Nobody typed a wrong one in 30 days.' : `At least ${plural(sum30(s.door), 'wrong try', 'wrong tries')} in 30 days, ${count(today)} today. It could be you.`, today >= 5 ? 'Look' : 'Fine', today >= 5 ? 'warn' : 'good'),
          line('Sign-in', !sum30(s.signin) ? 'Nobody was refused in 30 days.' : `${plural(sum30(s.signin), 'try was', 'tries were')} refused in 30 days: a wrong answer from Google, a blocked person or no room.`, 'Fine', 'good'),
          line('The most a day can cost', set0.aiDayTotal ? `${money(set0.aiDayTotal)} a day and ${money(set0.aiTotal)} a month, for everybody together.` : `Only the month has a limit: ${money(set0.aiTotal)}. One bad day could use it all.`, set0.aiDayTotal ? 'Limited' : 'No limit', set0.aiDayTotal ? 'good' : 'warn', set0.aiDayTotal ? null : btn('Set One', () => go('settings'), 'small')),
          line('Online copy', set0.syncOn ? `People can keep a copy of their food and workouts here, each after a yes of their own. ${plural(s.people.copies, 'person does', 'people do')}. The numbers are only counted; no page here shows them.` : 'Off: nothing is copied. What is already here stays until its owner deletes it.', set0.syncOn ? 'On' : 'Off', 'good', btn(set0.syncOn ? 'Switch Off' : 'Switch On', () => set({ syncOn: !set0.syncOn }, set0.syncOn ? 'The online copy is off' : 'The online copy is on'), 'small')),
          line('Social Hub', set0.hubOn ? `Friends see each other's posts, photos and live workouts, each after a yes of their own. ${plural(s.people.hubs || 0, 'person is', 'people are')} in it. What somebody reports stands under Activity.` : 'Off: nobody can open it. What is there stays until its owner deletes it.', set0.hubOn ? 'On' : 'Off', 'good', btn(set0.hubOn ? 'Switch Off' : 'Switch On', () => set({ hubOn: !set0.hubOn }, set0.hubOn ? 'The Social Hub is off' : 'The Social Hub is on'), 'small')),
          line('Nightly clean-up', s.tidiedAt ? `Last ran ${ago(s.tidiedAt, Date.now())}. It removes what is too old.` : 'It has not run yet. It runs every night at 03:17 UTC.', night ? 'Runs' : s.tidiedAt ? 'Stopped' : 'Not yet', night ? 'good' : s.tidiedAt ? 'bad' : 'warn'),
          line('Websites that may talk to the server', s.origins.join(', ') || 'None', count(s.origins.length), s.origins.length ? 'good' : 'warn'))),
        el('div', { className: 'two' },
          card('Whose Data Is Here', null, el('div', { className: 'tiles flat' }, tile('Agreed to the shared AI', count(s.people.agreed), s.people.notAgreed ? `${count(s.people.notAgreed)} not yet, so no AI for them` : 'everybody'), tile('Not used for a year', count(s.people.unused), 'deleted by itself after two years'),
            tile('Remembered after deleting', count(s.gone.n), s.gone.n ? `codes without a name, ${count(s.gone.blocked)} blocked` : 'nobody')),
            s.gone.shut.length > 0 && el('p', { className: 'sub', textContent: 'Blocked, and then they deleted their account. They cannot sign in again until you let them; no name is kept.' }),
            s.gone.shut.length > 0 && el('ul', { className: 'plain' }, s.gone.shut.map(g => el('li', {}, el('span', { textContent: 'Deleted on ' + day(Math.floor(g.at / DAY)) }), btn('Let Them In Again', async () => { if (await ask({ title: 'Let Them Sign In Again?', text: `Whoever deleted a blocked account on ${day(Math.floor(g.at / DAY))} can make a new one. Their limits stay.`, ok: 'Let Them In' })) act('POST', `/gone/${g.id}/lift`, null, 'They can sign in again'); }, 'small'))))),
          card('How Long It Is Kept', 'The privacy page promises the same.', el('ul', { className: 'plain' }, [['Accounts nobody uses', '2 years'], ['Days of use, AI use, activity', `${s.keep.counts} days`], ['Requests per hour', `${s.keep.traffic} days`], ['Signed-in devices', '180 days unused'], ['Deleted account, only a code', 'the month, or 1 year'], ['Undo of the whole database', '7 days']].map(([a, b]) => el('li', {}, el('span', { textContent: a }), el('b', { textContent: b })))))),
        headed(card('Rules to Follow', 'Your own list, to tick off. The page cannot check these for you, and it is no legal advice.', el('div', {}, RULES.map(([id, title, text]) => toggle(title, s.rules[id] ? `${text} Done on ${when(s.rules[id])}.` : text, !!s.rules[id], async (on, i) => { i.disabled = true;
          try { await api('PATCH', '/rules', { id, done: on }); if (on) s.rules[id] = Date.now(); else delete s.rules[id]; draw('again'); } catch (e) { i.checked = !on; i.disabled = false; toast(e.message, true); } })))), el('span', { className: 'badge' + (open ? '' : ' ok'), textContent: open ? `${open} open` : 'All done' })),
        card('If Something Happens', null, el('ul', { className: 'plain' },
          el('li', {}, el('div', {}, el('b', { textContent: 'The AI costs too much, or somebody misuses it' }), el('small', { textContent: 'Pause it for everybody, then look at People and block who does it.' })), d.aiIsOn ? btn('Pause AI', pauseAI, 'small') : btn('Switch AI On', resumeAI, 'small')),
          el('li', {}, el('div', {}, el('b', { textContent: 'A phone is stolen, or sign-ins may have leaked' }), el('small', { textContent: 'Everybody signs in again. Nothing they saved is lost.' })), btn('Sign Everybody Out', signOutAll, 'small danger')),
          el('li', {}, el('div', {}, el('b', { textContent: 'Your password or the Claude key may have leaked' }), el('small', { textContent: 'Delete the key in the Claude Console and make a new one. Change CONTROL_KEY or ANTHROPIC_API_KEY in the GitHub secrets, then run the deploy again.' }))),
          el('li', {}, el('div', {}, el('b', { textContent: 'Data of people got out' }), el('small', { textContent: 'You have 72 hours to tell the data protection authority (in Greece: dpa.gr), and you tell the people when it can harm them. Write down what happened and when you noticed.' }))))));
    };
    box.append(none('Loading…')); draw(); return { node: [box], draw };
  } },

  settings: { title: 'Settings', icon: 'settings', build() {
    const f = el('form', { className: 'stack' }); let dirty = false, shown = {};
    const num = (name, label, max, step, hint) => el('label', {}, label, el('input', { type: 'number', name, min: 0, max, step, required: true }), hint && el('small', { textContent: hint }));
    const sw = (name, a, b) => { const t = toggle(a, b, false); t.querySelector('input').name = name; return t; };
    const worst = el('p', { className: 'sub' }), save = el('div', { className: 'savebar', hidden: true }, el('span', { textContent: 'Not saved yet' }), btn('Undo', () => { dirty = false; fill(); }), el('button', { className: 'main', textContent: 'Save' }));
    f.append(
      el('div', { className: 'two' },
        card('AI Limits', 'For everybody without a limit of their own.', num('aiDay', 'AI requests per person, per day', 100000, 1), num('aiMonth', 'AI cost per person, per month ($)', 1000, .01), num('aiTotal', 'AI budget for everybody together, per month ($)', 10000, .01, 'When it is used up, the shared AI stops until the 1st.'), num('aiDayTotal', 'AI budget for everybody together, per day ($)', 10000, .01, 'A brake: one bad day cannot use up the month. 0 switches it off.'), worst),
        card('Saving Money', null, sw('smart', 'Smart Models', 'Off: every question goes to the fast, cheap model'), num('saverAt', 'Budget saver starts at (% of the budget)', 100, 1, 'From there on everybody gets the fast model. 0 switches it off.')),
        card('New People', null, sw('signups', 'New Accounts', 'New people can sign in'), sw('aiNeedsOk', 'Ask Me First', 'New people get the AI only after your OK'), num('maxUsers', 'Most accounts', 10000, 1)),
        card('Online Copy', 'Food, workouts and body data of people who said yes to it.', sw('syncOn', 'Online Copy', 'Off: nothing new is copied, what is here stays'), num('syncDay', 'Changes a day, everybody together', 1000000, 1, '30,000 fits the free plan and leaves room for sign-in and the AI. When it is used up, copying goes on the next day.')),
        card('Social Hub', 'Friends, posts and comments of people who said yes to it.', sw('hubOn', 'Social Hub', 'Off: nobody can open it, what is there stays')),
        card('Message to Everybody', 'Signed-in people see it once in the app.', el('label', {}, 'English', el('textarea', { name: 'notice', maxLength: 300, rows: 2 })), el('label', {}, 'Greek', el('textarea', { name: 'noticeEl', maxLength: 300, rows: 2 })))), save);
    const FLAGS = ['smart', 'signups', 'aiNeedsOk', 'syncOn', 'hubOn'], WHOLE = ['aiDay', 'maxUsers', 'saverAt', 'syncDay'], USD = ['aiMonth', 'aiTotal', 'aiDayTotal'], TEXT = ['notice', 'noticeEl'];
    const sum = () => { const e = f.elements, one = micros(e.aiMonth.value), all = micros(e.aiTotal.value), n = data.users.length; worst.textContent = `The most you can pay in a month is ${money(all)}. If all ${count(n)} people used everything they may, it would be ${money(one * n)}${one * n > all ? ', so the budget stops it first' : ''}.`; };
    const read = () => { const e = f.elements, b = {}; FLAGS.forEach(k => { b[k] = e[k].checked; }); WHOLE.forEach(k => { b[k] = +e[k].value; }); USD.forEach(k => { b[k] = micros(e[k].value); }); TEXT.forEach(k => { b[k] = e[k].value.trim(); }); return b; };
    const fill = () => { const e = f.elements, s = data.settings; FLAGS.forEach(k => { e[k].checked = s[k]; }); WHOLE.forEach(k => { e[k].value = s[k]; }); USD.forEach(k => { e[k].value = s[k] / 1e6; }); TEXT.forEach(k => { e[k].value = s[k]; }); save.hidden = true; shown = read(); sum(); };
    f.addEventListener('input', () => { dirty = true; save.hidden = false; sum(); });
    f.addEventListener('submit', async ev => { ev.preventDefault(); const b = changed(read(), shown); dirty = false; if (!Object.keys(b).length) fill(); else if (!await set(b)) dirty = true; });
    const pause = el('div', { className: 'row' }), tells = el('div', {}, none('Loading…')); drawTell(tells);
    const draw = () => { if (!dirty) fill(); pause.replaceChildren(data.aiIsOn ? btn('Pause AI', pauseAI) : btn('Switch AI On', resumeAI, 'main'), btn('Sign Everybody Out', signOutAll, 'danger')); };
    draw(); return { node: [f, el('div', { className: 'two' },
      card('This Page on This Device', null, el('div', { className: 'field' }, 'Look', choose([['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], kept('look') || 'auto', v => { keep('look', v); look(); }, 'Look')), toggle('Refresh by Itself', 'Every minute while the page is open', kept('auto') !== 'off', on => keep('auto', on ? 'on' : 'off'))),
      card('Messages to You', 'When somebody waits for your OK, the AI budget runs out, or something stops working. No names in them.', tells)),
      card('Emergency', 'If something goes wrong or a phone is stolen.', pause)], draw, busy: () => dirty };
  } },
};
// the owner's list on the Safety page; the ids are in server/src/control.js RULES
const RULES = [
  ['contact', 'Your Name and Address on the Privacy Page', 'People must know who to write to. They go into the app\'s settings file (PRIVACY); without them the app does not go online.'],
  ['legal', 'Somebody Who Knows the Law Read the Privacy Page', 'It was written with care, but not by a lawyer.'],
  ['prepaid', 'The Claude Account Is Prepaid', 'Automatic reload is off and a spend limit is set there too. Then even a stolen key cannot cost more than the credit.'],
  ['twofactor', 'Two-Step Sign-In Everywhere', 'For GitHub, Cloudflare, Google and Claude: whoever gets into one of them gets into the server.'],
  ['google', 'Google Knows the App', 'The sign-in screen in Google Cloud has the address of the privacy page and is published.'],
  ['contracts', 'The Data Protection Terms of Cloudflare and Anthropic', 'Both work with people\'s data for you. Read their terms for this and keep a copy.'],
  ['records', 'A Page About What You Do With Data', 'What is kept, why, where and for how long. The privacy page has most of it (GDPR article 30).'],
  ['risk', 'The Risks Are Written Down', 'Health data goes to an AI and, with the online copy, is kept here: write down what could go wrong and what protects people (GDPR article 35).'],
  ['breach', 'You Know What to Do When Data Gets Out', '72 hours to tell the authority. The steps are at the end of this page.'],
  ['requests', 'You Answer Within a Month', 'When somebody asks for a copy, a change or to be deleted. The buttons are on the page of each person.'],
  ['medical', 'The App Stays No Doctor', 'Never say that it finds or treats an illness: that would make it a medical device with its own rules.'],
  ['apple', 'Sign In With Apple, Before the iPhone App', 'Apple asks for it when an app has Google sign-in.'],
  ['stores', 'The Questions of Both App Stores', 'What data the app collects, and a web address where people can ask to be deleted (the privacy page).'],
];
const appName = a => { const m = /^(web|ios|android)\/(.+)$/.exec(a); return m ? { web: 'Website ', ios: 'iPhone ', android: 'Android ' }[m[1]] + m[2] : 'Unknown version'; };

// ---------- moving around ----------
function go(id, quiet) {
  const [name, arg] = id.split('/'), p = Object.hasOwn(PAGES, name) ? PAGES[name] : PAGES.overview; if (page && page.busy && page.busy() && page.id !== id && !quiet) { ask({ title: 'Leave Without Saving?', text: 'Your changes on this page are not saved yet.', ok: 'Leave', danger: true }).then(y => { if (y) go(id, true); else mark(); }); return; }
  tip(); $('title').textContent = p.title;
  const view = p.build ? p.build(arg) : (() => { const box = el('div', { className: 'stack' }), draw = () => box.replaceChildren(...p.draw()); draw(); return { node: [box], draw }; })();
  const same = page && page.id === id; page = { ...view, id, name: p === PAGES.overview ? 'overview' : name }; $('view').replaceChildren(...view.node); mark(); if (!same) { scrollTo(0, 0); if (document.activeElement !== document.body) $('title').focus({ preventScroll: true }); }
}
function mark() {
  try { if (location.hash.slice(1) !== page.id) history.pushState(null, '', '#' + page.id); } catch {}
  const on = PAGES[page.name].parent || page.name; [...$('nav').querySelectorAll('button')].forEach(b => b.dataset.page === on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
addEventListener('popstate', () => { if (data) go(location.hash.slice(1) || 'overview'); });
$('nav').append(el('b', { className: 'brand', textContent: 'Control Room' }), ...Object.entries(PAGES).filter(([, p]) => p.icon).map(([id, p]) => { const b = btn('', () => go(id)); b.dataset.page = id; b.append(icon(p.icon, 22), el('span', { textContent: p.title }), el('em', { hidden: true })); return b; }));

// ---------- find anything ----------
function openFinder() {
  if (!data || document.querySelector('dialog[open]')) return;
  const all = [...data.users.map(u => ({ t: nameOf(u), s: u.memo || 'Person', run: () => go('person/' + u.id) })), ...Object.entries(PAGES).filter(([, p]) => p.icon).map(([id, p]) => ({ t: p.title, s: 'Page', run: () => go(id) })),
    ...[[data.aiIsOn ? 'Pause AI' : 'Switch AI On', data.aiIsOn ? pauseAI : resumeAI], ['Write to Everybody', writeNotice], ['Change Limits', () => go('settings')], ['People at a Limit', () => go('people/limit')], ['Server Problems', () => go('activity/error')], ['Save People as a File', savePeople], ['Save AI Use as a File', saveUsage], ['Sign Everybody Out', signOutAll]].map(([t, run]) => ({ t, s: 'Button', run }))];
  const q = $('fq'), box = $('fl'); let hits = [], at = 0;
  const run = h => { $('finder').close(); h.run(); };
  const draw = () => { const w = q.value.trim().toLowerCase(); hits = all.filter(h => (h.t + ' ' + h.s).toLowerCase().includes(w)).sort((a, b) => b.t.toLowerCase().startsWith(w) - a.t.toLowerCase().startsWith(w)).slice(0, w ? 12 : 40); if (!w) hits = hits.filter(h => h.s === 'Page' || h.s === 'Button'); at = Math.min(at, Math.max(0, hits.length - 1));
    box.replaceChildren(...(hits.length ? hits.map((h, i) => { const b = btn('', () => run(h)); b.append(el('span', { textContent: h.t }), el('small', { textContent: h.s })); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', i === at); b.tabIndex = -1; return b; }) : [none('Nothing found.')])); if (box.children[at]) box.children[at].scrollIntoView({ block: 'nearest' }); };
  q.value = ''; q.oninput = () => { at = 0; draw(); }; q.onkeydown = e => { const m = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (m) { e.preventDefault(); at = (at + m + hits.length) % (hits.length || 1); draw(); } else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); run(hits[at]); } };
  draw(); $('finder').showModal(); q.focus();
}
addEventListener('keydown', e => { const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openFinder(); } });
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

// ---------- start ----------
function look() { const v = kept('look'); if (v === 'light' || v === 'dark') document.documentElement.dataset.look = v; else delete document.documentElement.dataset.look; }
async function load() {
  visit(); data = await api('GET', `/overview?days=${days}&since=${since}`); keep('cost', data.month + '|' + data.total.micros); $('login').hidden = true; $('room').hidden = false;
  const n = alerts().length, em = $('nav').querySelector('em'); em.hidden = !n; em.textContent = n; em.setAttribute('aria-label', plural(n, 'thing') + ' to look at');
  $('fresh').textContent = 'Updated ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (page) page.draw(); else go(location.hash.slice(1) || 'overview');
}
const reload = () => load().catch(e => toast(e.message, true));
function signOut() { key = null; data = null; page = null; keep('key'); try { sessionStorage.removeItem('control.key'); } catch {} document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('view').replaceChildren(); $('room').hidden = true; $('login').hidden = false; $('key').value = ''; $('login-msg').textContent = ''; }
$('login').addEventListener('submit', async e => {
  e.preventDefault(); key = $('key').value.trim(); const pass = key;
  try { await load(); if ($('keep').checked) keep('key', pass); else try { sessionStorage.setItem('control.key', pass); } catch {} } catch (x) { $('login-msg').textContent = x.message; }
});
$('find').append(icon('search', 22)); $('refresh').append(icon('refresh', 22)); $('leave').append(icon('leave', 22));
$('find').addEventListener('click', openFinder); $('refresh').addEventListener('click', reload); $('leave').addEventListener('click', async () => { if (DEMO) { location.search = ''; return; } if (told) await tellHere(false).catch(() => {}); signOut(); });
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (data && e.data && typeof e.data.go === 'string') go(e.data.go); });   // a message was tapped while the page is open
// it refreshes itself every minute, but only while somebody is there: a page left open all day would use up the database's free reading, and with it the app's
let there = Date.now(); const HERE = 10 * 60e3;
const renew = () => { if (data && !DEMO && kept('auto') !== 'off' && document.visibilityState === 'visible' && !document.querySelector('dialog[open]') && !(page && page.busy && page.busy())) reload(); };
const here = () => { const away = Date.now() - there > HERE; there = Date.now(); if (away) renew(); };
['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, here, { passive: true })); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') here(); });
setInterval(() => { if (Date.now() - there < HERE) renew(); }, 60000);
look(); $('demo').hidden = !DEMO;
if (key || DEMO) load().catch(e => { $('login').hidden = false; $('login-msg').textContent = e.message; }); else $('login').hidden = false;
