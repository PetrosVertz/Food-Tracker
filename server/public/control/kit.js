// The control room's building blocks: numbers in words, charts, dialogs. Text is only ever set as text, never as HTML.
export const $ = id => document.getElementById(id);
export const el = (tag, props, ...kids) => { const n = document.createElement(tag); Object.assign(n, props || {}); n.append(...kids.flat().filter(k => k != null && k !== false)); return n; };
const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, attrs, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };
const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3.5 5.5', ai: 'M12 3l2 6 6 3-6 3-2 6-2-6-6-3 6-3z',
  activity: 'M3 12h4l3-8 4 16 3-8h4', server: 'M4 4h16v7H4zM4 13h16v7H4zM8 7.5h.01M8 16.5h.01', settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', refresh: 'M20 5v5h-5M4 19v-5h5M19 10a7.5 7.5 0 0 0-13.5-2M5 14a7.5 7.5 0 0 0 13.5 2', leave: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  safety: 'M12 3l7.500 3v5.500c0 4.500-3 7.700-7.500 9.500-4.500-1.800-7.500-5-7.500-9.500V6zM9 12l2.200 2.200L15.200 10',
  back: 'M15 5l-7 7 7 7', good: 'M5 12.5l4.5 4.5L19 7.5', bad: 'M12 4l9 16H3zM12 10v4M12 17h.01', warn: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V13M12 16h.01', next: 'M9 5l7 7-7 7',
};
export const icon = (name, size = 20) => svg('svg', { class: 'ic', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));
export const btn = (text, onclick, className = '') => { const b = el('button', { type: 'button', className, textContent: text }); if (onclick) b.addEventListener('click', onclick); return b; };

// ---------- this device's own choices (a private window may refuse to keep them) ----------
export const keep = (k, v) => { try { v === undefined ? localStorage.removeItem('control.' + k) : localStorage.setItem('control.' + k, v); } catch {} };
export const kept = k => { try { return localStorage.getItem('control.' + k); } catch { return null; } };

// ---------- words and numbers ----------
export const count = n => Number(n).toLocaleString('en', { maximumFractionDigits: 1 });
export const money = m => { const d = m / 1e6; return '$' + (d === 0 || d >= 0.01 ? d.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : d.toFixed(4)); };
export const plural = (n, one, many) => `${count(n)} ${n === 1 ? one : many || one + 's'}`;
export const day = d => new Date(d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const secs = ms => ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s';
export const size = b => b < 1e5 ? '0.1 MB' : (b / 1e6).toFixed(1) + ' MB';
export const ago = (t, now) => { if (!t) return 'never'; const h = (now - t) / 3600e3; return h < 1.5 ? 'in the last hour' : h < 48 ? Math.round(h) + ' hours ago' : plural(Math.round(h / 24), 'day') + ' ago'; };
export const share = (a, b) => b ? Math.round(a / b * 100) + '%' : '0%';
export const total = (rows, k) => rows.reduce((a, x) => a + (x[k] || 0), 0);
/** "12% more than the 30 days before" */
export const versus = (now, before, days) => !before ? (now ? `nothing in the ${days} days before` : '') : Math.abs(now / before - 1) < .01 ? `the same as the ${days} days before` : `${Math.round(Math.abs(now / before - 1) * 100)}% ${now > before ? 'more' : 'less'} than the ${days} days before`;

// ---------- pieces ----------
export const card = (title, sub, ...kids) => el('section', { className: 'card' }, title && el('h2', { textContent: title }), sub && el('p', { className: 'sub', textContent: sub }), ...kids);
export const headed = (c, ...right) => { const h = c.querySelector('h2'), r = el('div', { className: 'hd' }); h.replaceWith(r); r.append(h, ...right); return c; };
export function meter(used, max, label) {
  const p = max > 0 ? Math.min(100, used / max * 100) : 100, i = el('i'); i.style.width = p + '%';
  const m = el('div', { className: 'meter' + (p >= 100 ? ' full' : p >= 80 ? ' near' : '') }, i);
  for (const [k, v] of Object.entries({ role: 'meter', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(p) })) m.setAttribute(k, v);
  return m;
}
export const tile = (label, value, sub, extra) => el('div', { className: 'tile' }, el('small', { textContent: label }), el('b', { textContent: value }), sub && el('span', { textContent: sub }), extra);
export const state = (text, kind) => el('span', { className: 'state ' + kind }, icon(kind === 'good' ? 'good' : kind === 'warn' ? 'warn' : 'bad', 14), text);
export const none = text => el('p', { className: 'sub none', textContent: text });
/** heads: [['Day'], ['Cost', 1 = a number]] */
export const table = (heads, rows) => el('div', { className: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, heads.map(([h, num]) => el('th', { textContent: h, className: num ? 'num' : '', scope: 'col' })))),
  el('tbody', {}, rows.map(r => el('tr', {}, r.map((c, i) => el('td', { className: heads[i][1] ? 'num' : '' }, c)))))));
/** one bar per line, longest first. rows: [{ name, v, text, onclick }] */
export const ranked = rows => { const top = Math.max(...rows.map(r => r.v), 0); return rows.length ? el('ul', { className: 'ranked' }, rows.map(r => { const i = el('i'); i.style.width = (top ? Math.max(1, r.v / top * 100) : 0) + '%';
  const inside = [el('span', { textContent: r.name }), el('span', { className: 'val', textContent: r.text }), el('span', { className: 'line' }, i)]; let b = el('div', {}, inside); if (r.onclick) { b = btn('', r.onclick); b.append(...inside); } return el('li', {}, b); })) : none('Nothing yet.'); };
/** one choice out of a few. opts: [[value, 'Text', count?]] */
export function choose(opts, now, onpick, label) {
  const g = el('div', { className: 'seg' }); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
  const mark = v => [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', opts[i][0] === v));
  g.append(...opts.map(([v, text, n]) => { const b = btn(text, () => { mark(v); onpick(v); }); if (n !== undefined) b.append(el('em', { textContent: n })); return b; })); mark(now); return g;
}
export function toggle(text, sub, on, onchange) {
  const i = el('input', { type: 'checkbox', checked: on }); i.setAttribute('role', 'switch');
  if (onchange) i.addEventListener('change', () => onchange(i.checked, i));
  return el('label', { className: 'switch' }, el('span', {}, text, sub && el('small', { textContent: sub })), i);
}

// ---------- charts ----------
export function tip(lines, e) {
  const t = $('tip'); if (!lines) { t.hidden = true; return; }
  t.replaceChildren(...lines.map(l => el('div', {}, l.c && el('i', { className: 'dot ' + l.c }), l.t || l))); t.hidden = false;
  const b = t.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, e.x - b.width / 2)) + 'px'; t.style.top = (e.y - b.height - 14 < 8 ? e.y + 20 : e.y - b.height - 14) + 'px';
}
const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), n = +(v / p).toFixed(6); return [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find(x => n <= x) * p; };
/** bars per day, stacked when there are several parts. days: [{ day, parts: [n, …], tip: [line, …] }], o: { show, label, whole, names } */
export function bars(days, o) {
  const box = el('div', { className: 'chart' }), sums = days.map(d => d.parts.reduce((a, b) => a + b, 0)), most = Math.max(...sums);
  if (!most) { box.append(none('Nothing yet.')); return box; }
  if (o.names) box.append(el('div', { className: 'legend' }, o.names.map((n, i) => el('span', {}, el('i', { className: 'dot s' + (i + 1) }), n))));
  const H = 190, L = 50, B = 24, T = 8, top = o.whole && most <= 10 ? Math.max(2, Math.ceil(most / 2) * 2) : nice(most), y = v => T + (H - T - B) * (1 - v / top);
  const plot = el('div'); box.append(plot);
  const draw = W => {
    const step = (W - L) / days.length, gap = step > 8 ? 2 : 1, w = Math.max(1, Math.min(26, step - gap));
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, tabindex: 0, role: 'img', 'aria-label': `${o.label}. Highest: ${o.show(most)}. Use the arrow keys to go through the days.` });
    for (const v of [top, top / 2, 0]) { s.append(svg('line', { class: 'grid', x1: L, x2: W, y1: y(v), y2: y(v) }), svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, o.show(v))); }
    const glow = svg('rect', { class: 'glow', y: T, height: H - T - B, width: step, x: -99 }); s.append(glow);
    days.forEach((d, i) => {
      const x = L + i * step + (step - w) / 2; let base = y(0); const last = d.parts.reduce((a, v, k) => v > 0 ? k : a, -1);
      d.parts.forEach((v, k) => { if (v <= 0) return; const h = Math.max(1.5, v / top * (H - T - B)), g = k < last && h > 4 ? 2 : 0, r = k === last ? Math.min(4, h, w / 2) : 0;
        s.append(svg('path', { class: 'fill s' + (k + 1), d: `M${x} ${base}v${-(h - g - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - g - r}z` })); base -= h; });
      const each = Math.max(1, Math.ceil(days.length / (W < 480 ? 4 : 7)));
      if ((days.length - 1 - i) % each === 0) { const end = i === days.length - 1; s.append(svg('text', { x: end ? W : L + (i + .5) * step, y: H - 6, 'text-anchor': end ? 'end' : 'middle' }, day(d.day))); }
    });
    let at = -1;
    const show = (i, e) => { at = Math.max(0, Math.min(days.length - 1, i)); glow.setAttribute('x', L + at * step); const b = s.getBoundingClientRect(); tip([{ t: day(days[at].day) }, ...days[at].tip], e || { x: b.x + (L + (at + .5) * step) * b.width / W, y: b.y + 24 }); };
    const hide = () => { at = -1; glow.setAttribute('x', -99); tip(); };
    const over = e => { const b = s.getBoundingClientRect(), i = Math.floor(((e.clientX - b.x) * W / b.width - L) / step); if (i < 0) hide(); else show(i, { x: e.clientX, y: b.y + 24 }); };
    s.addEventListener('pointermove', over); s.addEventListener('pointerdown', over); s.addEventListener('pointerleave', hide); s.addEventListener('blur', hide);
    s.addEventListener('keydown', e => { const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!m) return; e.preventDefault(); show(at < 0 ? days.length - 1 : at + m); });
    plot.replaceChildren(s);
  };
  let W = 0; new ResizeObserver(() => { const n = Math.round(plot.clientWidth); if (n > 0 && n !== W) { W = n; draw(W); } }).observe(plot);
  return box;
}
/** a small line without numbers, for a tile */
export function spark(values, label) {
  const top = Math.max(...values, 1), n = values.length - 1, pt = values.map((v, i) => `${(i / n * 100).toFixed(1)},${(27 - v / top * 24).toFixed(1)}`);
  return svg('svg', { class: 'spark', viewBox: '0 0 100 30', height: 30, preserveAspectRatio: 'none', role: 'img', 'aria-label': label }, svg('polygon', { points: `0,30 ${pt.join(' ')} 100,30` }), svg('polyline', { points: pt.join(' ') }));
}
const level = (v, top) => v <= 0 ? 0 : Math.min(4, Math.ceil(v / top * 4));
const scale = () => el('div', { className: 'scale' }, 'Less', [0, 1, 2, 3, 4].map(l => el('i', { className: 'cell l' + l })), 'More');
const cell = (l, text) => { const c = el('i', { className: 'cell l' + l }), at = e => { const b = c.getBoundingClientRect(); tip([text], { x: b.x + b.width / 2, y: b.y }); }; c.addEventListener('pointerenter', at); c.addEventListener('pointerdown', at); c.addEventListener('pointerleave', () => tip()); return c; };
/** weekday × hour. v[weekday 0 = Monday][hour] */
export function heat(v, label) {
  const top = Math.max(...v.flat(), 1), names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], g = el('div', { className: 'heat' }); g.setAttribute('role', 'img'); g.setAttribute('aria-label', label);
  v.forEach((row, d) => g.append(el('span', { textContent: names[d] }), ...row.map((n, h) => cell(level(n, top), `${names[d]} ${String(h).padStart(2, '0')}:00 · ${plural(n, 'request')}`))));
  g.append(el('span'), ...Array.from({ length: 24 }, (_, h) => el('span', { className: 'hr', textContent: h % 6 ? '' : String(h).padStart(2, '0') }))); return el('div', {}, g, scale());
}
/** 13 weeks of days; on = the days the app was used, use = AI requests that day */
export function calendar(today, on, use) {
  const start = today - 90, lead = (new Date(start * 864e5).getUTCDay() + 6) % 7, g = el('div', { className: 'cal' }), top = Math.max(...Object.values(use), 1); g.setAttribute('role', 'img'); g.setAttribute('aria-label', `Used the app on ${plural(on.length, 'day')} of the last 91`);
  for (let i = 0; i < lead; i++) g.append(el('i'));
  for (let d = start; d <= today; d++) { const n = use[d] || 0, yes = on.includes(d) || n > 0; g.append(cell(yes ? Math.max(1, level(n, top)) : 0, `${day(d)} · ${yes ? n ? plural(n, 'AI request') : 'used the app, no AI' : 'not used'}`)); }
  return el('div', {}, g, scale());
}

// ---------- messages ----------
let gone; export function toast(text, bad) { const t = $('toast'); t.textContent = text; t.className = bad ? 'show bad' : 'show'; clearTimeout(gone); gone = setTimeout(() => { t.className = ''; }, bad ? 6000 : 3000); }
/** a question. o: { title, text, ok, danger, word: must be typed, fields: [nodes] } → true / false */
export function ask(o) {
  const d = $('ask'), yes = $('ask-yes'); $('ask-t').textContent = o.title; $('ask-p').textContent = o.text || ''; yes.textContent = o.ok; yes.className = o.danger ? 'danger solid' : 'main'; yes.disabled = false; yes.hidden = !o.ok;
  const f = [...(o.fields || [])];
  if (o.word) { const i = el('input', { autocomplete: 'off' }); f.push(el('label', {}, `Type ${o.word} to go on`, i)); yes.disabled = true; i.addEventListener('input', () => { yes.disabled = i.value.trim() !== o.word; }); }
  $('ask-f').replaceChildren(...f); d.returnValue = ''; d.showModal();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}
/** a table as a file for Excel or Numbers. A cell that could be read as a formula is made harmless. */
export const saveFile = (name, text, type) => { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
export function download(name, heads, rows) {
  const safe = v => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  saveFile(name + '.csv', '\ufeff' + [heads, ...rows].map(r => r.map(safe).join(',')).join('\n'), 'text/csv');
}
