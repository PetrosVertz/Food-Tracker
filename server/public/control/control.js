// The control room page. Everything comes from /control/api (server/src/control.js). Text is only ever set as text, never as HTML.
const $ = id => document.getElementById(id), KEY = 'control.key';
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); Object.assign(n, props); n.append(...kids.filter(k => k != null)); return n; };
const svg = (tag, attrs) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
let key = sessionStorage.getItem(KEY) || localStorage.getItem(KEY), data = null, open = null, dirty = false;

// ---------- words and numbers ----------
const count = n => Number(n).toLocaleString('en');
const money = m => { const d = m / 1e6; return '$' + (d === 0 || d >= 0.01 ? d.toFixed(2) : d.toFixed(4)); };
const day = d => new Date(d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const ago = t => { if (!t) return 'never'; const h = (data.now - t) / 3600e3; return h < 1.5 ? 'in the last hour' : h < 48 ? Math.round(h) + ' hours ago' : Math.round(h / 24) + ' days ago'; };
const nameOf = u => u.name || 'Person ' + u.id.slice(0, 4);
const plural = (n, one) => `${count(n)} ${one}${n === 1 ? '' : 's'}`;
const ERR = { wrong_password: 'That password is not right.', control_off: 'The control room has no password yet. Set CONTROL_KEY (20 letters or more) and deploy again.', bad_value: 'One of the numbers is not allowed.', no_user: 'This person is gone.' };

async function api(method, path, body) {
  let r; try { r = await fetch('/control/api' + path, { method, headers: { authorization: 'Bearer ' + key }, body: body && JSON.stringify(body) }); } catch { throw new Error('The server could not be reached.'); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const code = j.error && j.error.code;
  if (code === 'wrong_password' || code === 'control_off') signOut();
  throw new Error(ERR[code] || 'Something went wrong (' + (code || r.status) + ').');
}

// ---------- pieces ----------
function meter(used, max, label) {
  const p = max > 0 ? Math.min(100, used / max * 100) : 100, i = el('i'); i.style.width = p + '%';
  const m = el('div', { className: 'meter' + (p >= 100 ? ' full' : '') }, i);
  m.setAttribute('role', 'meter'); m.setAttribute('aria-label', label); m.setAttribute('aria-valuemin', 0); m.setAttribute('aria-valuemax', 100); m.setAttribute('aria-valuenow', Math.round(p));
  return m;
}
const tile = (label, value, sub, bar) => el('div', { className: 'tile' }, el('small', { textContent: label }), el('b', { textContent: value }), el('span', { textContent: sub }), bar);
function table(node, heads, rows) {
  node.replaceChildren(el('thead', {}, el('tr', {}, ...heads.map(([h, num]) => el('th', { textContent: h, className: num ? 'num' : '', scope: 'col' })))),
    el('tbody', {}, ...rows.map(r => el('tr', {}, ...r.map((c, i) => c instanceof HTMLTableCellElement ? c : el('td', { className: heads[i][1] ? 'num' : '' }, c))))));
}
function tip(text, e) { const t = $('tip'); if (!text) { t.hidden = true; return; } t.textContent = text; t.hidden = false; const b = t.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, e.x - b.width / 2)) + 'px'; t.style.top = Math.max(8, e.y - b.height - 12) + 'px'; }

// one bar per day. values: [{ day, v, text }]
function bars(node, values, show, label) {
  const W = Math.max(280, Math.round(node.clientWidth) || 600), H = 170, L = 48, B = 22, T = 10, top = Math.max(...values.map(x => x.v));
  if (!top) { node.replaceChildren(el('p', { className: 'sub', textContent: 'Nothing yet.' })); return; }
  const step = (W - L) / values.length, w = Math.min(24, step - 2), y = v => T + (H - T - B) * (1 - v / top);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': label });
  [top, top / 2, 0].forEach(v => { if (v % 1 && show === count) return; s.append(svg('line', { class: 'grid', x1: L, x2: W, y1: y(v), y2: y(v) })); const t = svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }); t.textContent = show(v); s.append(t); });
  values.forEach((x, i) => {
    const left = L + i * step, h = x.v ? Math.max(2, y(0) - y(x.v)) : 0, r = Math.min(4, h, w / 2), bx = left + (step - w) / 2, by = y(0) - h;
    const hit = svg('rect', { class: 'hit', x: left, y: T, width: step, height: H - T - B, tabindex: 0, role: 'img', 'aria-label': x.text.replace(/\n/g, ', ') });
    const at = () => { const b = hit.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + 20 }; };
    hit.addEventListener('pointermove', e => tip(x.text, { x: e.clientX, y: e.clientY })); hit.addEventListener('pointerleave', () => tip()); hit.addEventListener('focus', () => tip(x.text, at())); hit.addEventListener('blur', () => tip());
    s.append(hit, svg('path', { class: 'bar', 'pointer-events': 'none', d: h ? `M${bx} ${by + h}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z` : 'M0 0' }));
    if ((values.length - 1 - i) % 7 === 0) { const t = svg('text', { x: i === values.length - 1 ? W : left + step / 2, y: H - 5, 'text-anchor': i === values.length - 1 ? 'end' : 'middle' }); t.textContent = day(x.day); s.append(t); }
  });
  node.replaceChildren(s);
}
const last30 = rows => Array.from({ length: 30 }, (_, i) => { const d = data.today - 29 + i, r = rows.filter(x => x.day === d), sum = k => r.reduce((a, x) => a + x[k], 0); return { day: d, requests: sum('requests'), failed: sum('failed'), tokIn: sum('tokIn'), tokOut: sum('tokOut'), micros: sum('micros') }; });

// ---------- the page ----------
function state(u) {
  if (u.blocked) return ['Blocked', 'bad'];
  if (!data.settings.aiOn || !u.limits.on) return ['AI off', 'bad'];
  if (u.today >= u.limits.day) return ['Day limit reached', 'bad'];
  if (u.micros >= u.limits.month) return ['Month limit reached', 'bad'];
  return ['OK', 'good'];
}
function drawPeople() {
  const q = $('find').value.trim().toLowerCase(), list = data.users.filter(u => nameOf(u).toLowerCase().includes(q));
  if (!list.length) { $('people').replaceChildren(el('tbody', {}, el('tr', {}, el('td', { textContent: data.users.length ? 'Nobody with that name.' : 'Nobody has signed in yet.' })))); return; }
  table($('people'), [['Name'], ['AI Today', 1], ['AI This Month'], ['Requests This Month', 1], ['Last Seen']], list.map(u => {
    const b = el('button', { textContent: nameOf(u) }); b.addEventListener('click', () => showPerson(u.id));
    const [s, c] = state(u);
    return [el('div', { className: 'who' }, b, el('span', { className: 'state ' + c, textContent: s })), `${count(u.today)} of ${count(u.limits.day)}`,
      el('div', {}, `${money(u.micros)} of ${money(u.limits.month)}`, meter(u.micros, u.limits.month, 'AI cost this month')), count(u.requests), ago(u.lastSeen)];
  }));
}
function draw() {
  const d = data, days = last30(d.usage), today = days[29], active = d.users.filter(u => d.now - u.lastSeen < 864e5).length, mb = d.dbBytes / 1e6;
  $('tiles').replaceChildren(
    tile('People', count(d.users.length), `${count(active)} active in the last 24 hours`),
    tile('AI cost this month', money(d.total.micros), `of ${money(d.settings.aiTotal)} for everybody`, meter(d.total.micros, d.settings.aiTotal, 'AI budget of this month')),
    tile('AI requests today', count(today.requests), today.failed ? `${count(today.failed)} failed` : 'none failed'),
    tile('Database', mb < 0.1 ? '0.1 MB' : mb.toFixed(1) + ' MB', 'of 500 MB free', meter(mb, 500, 'Database size')));
  const text = x => `${day(x.day)}\n${money(x.micros)}\n${plural(x.requests, 'request')}${x.failed ? `\n${count(x.failed)} failed` : ''}`;
  bars($('chart'), days.map(x => ({ day: x.day, v: x.micros, text: text(x) })), money, 'AI cost per day');
  table($('days'), [['Day'], ['Cost', 1], ['Requests', 1], ['Failed', 1], ['Words In (Tokens)', 1], ['Words Out (Tokens)', 1]], [...days].reverse().filter(x => x.requests).map(x => [day(x.day), money(x.micros), count(x.requests), count(x.failed), count(x.tokIn), count(x.tokOut)]));
  drawPeople();
  const on = (t, good, yes, no) => el('li', {}, t, el('span', { className: 'state ' + (good ? 'good' : 'bad'), textContent: good ? yes : no }));
  $('ready').replaceChildren(on('Server and database', true, 'Working'), on('Shared AI key', d.ready.ai, 'Set', 'Not set'), on('Google sign-in', d.ready.google, 'On', 'Off'), on('Apple sign-in', d.ready.apple, 'On', 'Off'));
  $('devices').replaceChildren(...(d.devices.length ? d.devices.map(x => el('li', {}, x.app === 'unknown' ? 'Unknown version' : x.app.replace('/', ' '), el('span', { textContent: count(x.n) }))) : [el('li', { textContent: 'None yet' })]));
  $('events').replaceChildren(...(d.events.length ? d.events.map(e => el('li', {}, el('span', { textContent: ({ error: 'Problem: ', ai: 'AI: ', control: '' }[e.kind] || '') + (e.userId ? (e.name || 'Person ' + e.userId.slice(0, 4)) + ': ' : '') + e.text }), el('time', { textContent: new Date(e.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) }))) : [el('li', { textContent: 'Nothing yet' })]));
  if (!dirty) { const f = $('general').elements, s = d.settings; f.aiOn.checked = s.aiOn; f.signups.checked = s.signups; f.aiDay.value = s.aiDay; f.maxUsers.value = s.maxUsers; f.aiMonth.value = s.aiMonth / 1e6; f.aiTotal.value = s.aiTotal / 1e6; }
  $('fresh').textContent = 'Updated ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
async function load() {
  data = await api('GET', '/overview');
  $('login').hidden = true; $('room').hidden = false; draw();
}
const reload = () => load().catch(e => { $('fresh').textContent = e.message; });

function say(form, text, bad) { const m = form.querySelector('.msg'); m.textContent = text; m.classList.toggle('bad', !!bad); }
const micros = v => Math.round(v * 1e6);

async function showPerson(id) {
  const u = data.users.find(x => x.id === id); if (!u) return;
  open = u; $('p-name').textContent = nameOf(u);
  $('p-sub').textContent = `Joined ${day(Math.floor(u.createdAt / 864e5))} with ${u.via === 'apple' ? 'Apple' : 'Google'}. Last seen ${ago(u.lastSeen)}.`;
  const tiles = more => $('p-tiles').replaceChildren(tile('AI today', count(u.today), `of ${count(u.limits.day)} requests`, meter(u.today, u.limits.day, 'AI today')), tile('AI this month', money(u.micros), `of ${money(u.limits.month)}`, meter(u.micros, u.limits.month, 'AI this month')), more);
  tiles(tile('Saved records', '…', '')); $('p-chart').replaceChildren();
  const f = $('p-form').elements; f.aiOn.checked = u.limits.on; f.aiDay.value = u.own.aiDay ?? ''; f.aiDay.placeholder = `General: ${data.settings.aiDay}`; f.aiMonth.value = u.own.aiMonth == null ? '' : u.own.aiMonth / 1e6; f.aiMonth.placeholder = `General: ${data.settings.aiMonth / 1e6}`; f.name.value = u.name || '';
  say($('p-form'), ''); $('p-block').textContent = u.blocked ? 'Unblock' : 'Block';
  if (!$('person').open) $('person').showModal();
  try {
    const p = await api('GET', '/users/' + id); if (open !== u) return;
    tiles(tile('Saved records', count(p.records), `${(p.chars / 1e6).toFixed(1)} MB, ${plural(p.devices.reduce((a, x) => a + x.n, 0), 'device')}`));
    bars($('p-chart'), last30(p.usage).map(x => ({ day: x.day, v: x.requests, text: `${day(x.day)}\n${plural(x.requests, 'request')}\n${money(x.micros)}` })), count, 'AI requests per day');
  } catch (e) { say($('p-form'), e.message, true); }
}
async function act(method, path, body, form) {
  const id = open && open.id;
  try { await api(method, path, body); await load(); if (id && $('person').open && data.users.some(u => u.id === id)) await showPerson(id); say(form, 'Saved'); return true; }
  catch (e) { say(form, e.message, true); return false; }
}

// ---------- buttons ----------
$('general').addEventListener('input', () => { dirty = true; say($('general'), 'Not saved yet'); });
$('general').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.elements; dirty = false;
  if (!await act('PATCH', '/settings', { aiOn: f.aiOn.checked, signups: f.signups.checked, aiDay: +f.aiDay.value, maxUsers: +f.maxUsers.value, aiMonth: micros(f.aiMonth.value), aiTotal: micros(f.aiTotal.value) }, e.target)) dirty = true;
});
$('p-form').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.elements;
  act('PATCH', '/users/' + open.id, { aiOn: f.aiOn.checked ? null : false, aiDay: f.aiDay.value === '' ? null : +f.aiDay.value, aiMonth: f.aiMonth.value === '' ? null : micros(f.aiMonth.value), name: f.name.value.trim() || null }, e.target);
});
$('p-block').addEventListener('click', () => { if (open.blocked || confirm(`Block ${nameOf(open)}? The server will refuse them until you unblock them. Their data stays.`)) act('PATCH', '/users/' + open.id, { blocked: !open.blocked }, $('p-form')); });
$('p-out').addEventListener('click', () => { if (confirm(`Sign ${nameOf(open)} out on every device?`)) act('POST', '/users/' + open.id + '/signout', null, $('p-form')); });
$('p-del').addEventListener('click', async () => {
  if (prompt(`This deletes ${nameOf(open)}'s account and everything saved on the server. It cannot be undone.\nType DELETE to go on.`) !== 'DELETE') return;
  if (await act('DELETE', '/users/' + open.id, null, $('p-form'))) $('person').close();
});
$('p-close').addEventListener('click', () => $('person').close());
$('person').addEventListener('close', () => { open = null; tip(); });
$('find').addEventListener('input', drawPeople);
$('refresh').addEventListener('click', reload);
$('leave').addEventListener('click', signOut);
function signOut() { key = null; data = null; sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); if ($('person').open) $('person').close(); $('room').hidden = true; $('login').hidden = false; $('key').value = ''; $('login-msg').textContent = ''; }
$('login').addEventListener('submit', async e => {
  e.preventDefault(); key = $('key').value.trim(); const keep = $('keep').checked;
  try { await load(); (keep ? localStorage : sessionStorage).setItem(KEY, key); } catch (x) { $('login-msg').textContent = x.message; }
});
let wide = innerWidth; addEventListener('resize', () => { if (data && innerWidth !== wide) { wide = innerWidth; draw(); } });
setInterval(() => { if (data && !open && document.visibilityState === 'visible') reload(); }, 60000);
if (key) load().catch(e => { $('login').hidden = false; $('login-msg').textContent = e.message; }); else $('login').hidden = false;
