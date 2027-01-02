// Social Hub with friends (server: server/src/social.js): the feed of finished workouts, fist bumps, comments, who trains right now, messages into a friend's workout,
// friend profiles, Compare, friend codes, and the friends in the leaderboards. Everything goes through Server.hub (js/platform/server.js).
// Food Track · Gym Buddy — plain browser script (no build step). While the app has no server the hub runs on this phone alone (solo(), LOCAL): your own posts, photos, fist bumps
// and comments, no friends. With a server whose owner has the hub closed, on() is false and the page stays as js/profile.js draws it.
// What this phone keeps is Store name 'hub' (this phone only): { user: whose notes these are, has: the server has a hub, me, people: as last heard, got: last message shown,
//   live: this phone said it trains, quiet: never say it, card / face: what the server knows of the profile, hidden: posts hidden here, posted: { workout id: post id },
//   auto: false = finished workouts are not posted, due: finished workouts not up yet [{ ses, id, who, at, cap, wait }], shots: workouts whose photo waits, skip: workouts the photo question stays away,
//   solo / soloFor: the posts made without a server [{ id, at }], and { workout id: post id }; wipe() keeps them, asked: the workout the photo question was asked in, no: Not Now in a row, told: requests already shown, ph: posts whose photo is kept }
// Pictures and the last feed are in the large store (cold: 'hub:faces', 'hub:feed', 'hub:ph:<post>', 'hub:shot:<workout>'; without a server 'hub:solo:<post>' and its photo
// 'hub:solo:<post>:img'), never in a backup.

const Social = (() => {
  const FIST = '<path d="M3 8.2a2.25 2.25 0 0 1 4.5 0v3a2.25 2.25 0 0 1-4.5 0zM7.5 7.2a2.25 2.25 0 0 1 4.5 0v4a2.25 2.25 0 0 1-4.5 0zM12 7.2a2.25 2.25 0 0 1 4.5 0v4a2.25 2.25 0 0 1-4.5 0zM16.5 8.2a2.25 2.25 0 0 1 4.5 0v3a2.25 2.25 0 0 1-4.5 0z"/><path d="M3 11v3.5a6 6 0 0 0 6 6h6a6 6 0 0 0 6-6V11"/><path d="M21 14.2c-.6 1.7-1.900 2.6-3.800 2.600h-5.400"/>';   // a fist from the front, knuckles first (own drawing)
  const TALK = '<path d="M7.900 20A9 9 0 1 0 4 16.100L2 22Z"/>', DOTS = '<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>', COPY = '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>';
  const ic = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const big = () => Store.big, JPG = 'data:image/jpeg;base64,', B64 = /^[A-Za-z0-9+/]+={0,2}$/;

  // ---------- what this phone knows ----------
  let N = Store.load('hub', null) || {}, F = {};   // F: faces { id: { v, img } }
  const keep = p => { N = { ...N, ...p }; Store.save('hub', N); };
  const solo = () => !Server.on(), HUB = () => solo() ? LOCAL : Server.hub;
  const hs = () => HUB().state(), joined = () => !!(hs() && hs().joined && hs().open), myId = () => solo() ? 'me' : Server.account().id;
  // no server yet: this phone answers what the server would. One record per post, so a record that cannot be read is left alone and never written over
  const LOCAL = (() => {
    const K = id => 'hub:solo:' + id, no = k => Object.assign(new Error(t(k)), { code: k === 'hbSoloGone' ? 'hub_gone' : k }), list = () => N.solo || [];
    const read = async id => { const r = list().some(x => x.id === id) && await big().getCold(K(id)); if(!r) throw no('hbSoloGone'); return r; }, write = async r => { if(!(await big().putCold(K(r.id), r))) throw no('hbSoloFull'); };
    const me = () => ({ id: 'me', name: profile.name || '' }), line = c => ({ id: c.id, by: me(), at: c.at, text: c.text, del: true });
    const show = r => { const c = r.talk[r.talk.length - 1]; return { id: r.id, at: r.at, by: me(), own: true, body: r.body, caption: r.caption, photo: r.photo, bumps: r.mine ? 1 : 0, mine: r.mine, who: [], comments: r.talk.length, last: c ? { name: myName(), text: c.text } : null }; };
    const GET = {
      friends: async () => ({ me: {}, people: [] }), faces: async () => ({ faces: {} }),
      async feed(q){ const l = [...list()].reverse().filter(x => !(q && q.before) || x.at < q.before), got = await Promise.all(l.slice(0, 20).map(x => read(x.id).catch(() => null))); return { posts: got.filter(Boolean).map(show), more: l.length > 20 }; },
      async talk(q){ const r = await read(q.id); return { bumps: r.mine ? [me()] : [], comments: r.talk.map(line) }; },
      async photo(q){ const img = await big().getCold(K(q.id) + ':img'); if(!img) throw no('hbSoloGone'); return { img }; } };
    const DO = {
      async post(b){ if(list().some(x => x.id === b.id)) return {}; const at = Date.now(); if(b.photo && !(await big().putCold(K(b.id) + ':img', b.photo))) throw no('hbSoloFull');
        await write({ id: b.id, at, body: b.body, caption: String(b.caption || '').trim().slice(0, 200), photo: !!b.photo, mine: false, talk: [] }); keep({ solo: [...list(), { id: b.id, at }] }); return {}; },
      async unpost(b){ keep({ solo: list().filter(x => x.id !== b.id) }); await big().delCold(K(b.id)); await big().delCold(K(b.id) + ':img'); return {}; },
      async words(b){ const r = await read(b.id); r.caption = String(b.text || '').trim().slice(0, 200); await write(r); return { caption: r.caption }; },
      async bump(b){ const r = await read(b.id); r.mine = !!b.on; await write(r); return {}; },
      async comment(b){ const r = await read(b.id), c = { id: Math.max(Date.now(), ...r.talk.map(x => x.id + 1)), at: Date.now(), text: b.text }; r.talk.push(c); await write(r); return line(c); },
      async uncomment(b){ const r = await read(TP); r.talk = r.talk.filter(c => c.id !== b.id); await write(r); return {}; } };
    const run = (o, w, b) => o[w] ? o[w](b) : Promise.reject(no('hbSoloF'));
    return { state: () => ({ open: true, joined: true, was: true, name: profile.name || '', code: '' }), do: (w, b) => run(DO, w, b), get: (w, q) => run(GET, w, q), out(){} };
  })();
  /** the page is the hub with tabs: no server yet (this phone alone), or the server has a hub and it is open, or this person is already in it */
  const on = () => { if(solo()) return true; if(Server.signedIn()){ const h = hs(); return h ? !!(h.open || h.joined) : !!N.has; } const c = Server.offers(); return c ? !!c.hub : !!N.has; };
  const people = () => joined() ? N.people || [] : [], friends = () => people().filter(p => p.state === 'friend'), byId = id => people().find(p => p.id === id);
  const training = p => !!(p && p.live && heardAt > Date.now() - 20 * 60e3), hidden = id => (N.hidden || []).includes(id);
  const wrong = e => { if(e && e.code === 'hub_join'){ HUB().out(); draw(); } toast(e.message, undefined, undefined, 'warning'); };
  let heardAt = 0;
  /** signed in as somebody else, signed out, or left the hub: nothing of before stays */
  function sync(){ if(solo()) return; const h = hs(), who = Server.signedIn() && h && h.joined ? myId() : null, c = Server.offers();
    if(N.user && (N.user !== who)){ if(!Server.signedIn() || h) wipe(); }
    if(who && !N.user) keep({ user: who });
    const has = h ? !!(h.open || h.joined) : c && !Server.signedIn() ? !!c.hub : N.has; if(!!has !== !!N.has) keep({ has: !!has });
    dot(); draw(); plan(1200); }
  function wipe(){ (N.ph || []).forEach(id => big().delCold('hub:ph:' + id)); ['hub:faces', 'hub:feed', ...(N.shots || []).map(shotKey)].forEach(k => big().delCold(k)); N = { has: N.has, ...(N.auto === false ? { auto: false } : {}), ...(N.solo ? { solo: N.solo, soloFor: N.soloFor } : {}) }; Store.save('hub', N); F = {}; FEED = null; MORE = false; P.clear(); PH.clear(); SHOT = null; NEWS = 0; }

  // ---------- people and their pictures ----------
  /** your own name everywhere in the hub (owner, 2 Jan 2027: the name, not "You"): the username once joined, before that the name in the profile; "You" only when there is none */
  const myName = () => String((hs() || {}).name || profile.name || Account.current().name || '').trim() || t('pfYou');
  const face = p => p.id === myId() ? avatarHtml() || svgIcon('user', 20, 2) : p.face && F[p.id] && F[p.id].img ? `<img class="avimg" src="${JPG}${F[p.id].img}" alt="">` : `<b class="avini">${esc((p.name || '').charAt(0).toUpperCase())}</b>`;
  const av = (p, cls = '') => `<span class="hbav ${cls}" data-hbface="${esc(p.id)}">${face(p)}</span>`;
  const nm = p => p.id === myId() ? myName() : p.name;
  let asking = new Set();
  async function wantFaces(list){ const need = [...new Map(list.filter(p => p && p.id && p.id !== myId() && p.face && (!F[p.id] || F[p.id].v !== p.face) && !asking.has(p.id)).map(p => [p.id, p])).values()].slice(0, 20); if(!need.length) return;
    need.forEach(p => asking.add(p.id));
    try{ const r = await HUB().get('faces', { ids: need.map(p => p.id).join() }); need.forEach(p => { const img = r.faces[p.id]; F[p.id] = { v: p.face, img: B64.test(img || '') ? img : '' }; document.querySelectorAll(`[data-hbface="${CSS.escape(p.id)}"]`).forEach(e => { e.innerHTML = face(p); }); });
      const ids = Object.keys(F); if(ids.length > 300) ids.slice(0, ids.length - 300).forEach(id => delete F[id]); big().putCold('hub:faces', F); }catch(e){}
    need.forEach(p => asking.delete(p.id)); }
  /** friends, requests, who trains: → true when something on screen may be different */
  async function pull(){ const r = await HUB().get('friends'); heardAt = Date.now(); const was = JSON.stringify(N.people || []); keep({ me: r.me, people: r.people }); wantFaces(r.people); return was !== JSON.stringify(r.people); }

  // the profile friends see. Never body weight, food or notes. The first three ranks are the ones shown on it, the rest is for Compare
  function card(){ const v = Streak.view(), ranks = rankList(), top = rankPicks(ranks), all = [...top, ...ranks.filter(r => !top.includes(r))].slice(0, 12), lifts = {};
    LB_LIFTS.forEach(id => { const b = boardBest(id); if(b) lifts[id] = { kg: b.kg, date: b.date }; });
    return { lifts, streak: v.total, best: v.best, workouts: sessions.length, ach: Ach.count(), kg: Math.round(sessions.reduce((a, s) => a + (+s.vol || 0), 0)), ranks: all.map(r => ({ id: r.exId, n: r.name, tier: r.tier, rn: r.n })) }; }
  const small = src => new Promise(res => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.drawImage(i, 0, 0, 128, 128); res(c.toDataURL('image/jpeg', .8).slice(JPG.length)); }; i.onerror = () => res(null); i.src = src; });
  const mark = s => { let x = 5381; for(let i = 0; i < s.length; i++) x = (x * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + '.' + x; };
  async function pushCard(){ if(solo() || !joined() || !Server.signedIn()) return; const c = card(), k = JSON.stringify({ ...c, ranks: c.ranks.map(r => [r.id, r.rn]) }), ph = mark(pfPhoto()); if(N.card === k && N.face === ph) return;
    const b = { card: c }; if(N.face !== ph) b.face = pfPhoto() ? await small(pfPhoto()) : null; await HUB().do('card', b); keep({ card: k, face: ph }); }

  // ---------- the phone tells what is going on and hears what is new ----------
  let T = 0, busy = false, last = 0, NEWS = 0, cardAt = 0;
  const hubOpen = () => location.hash === '#profile' || !!document.querySelector('#ovHbFriend.open, #ovHbLive.open');
  const plan = ms => { clearTimeout(T); if(!solo()) T = setTimeout(tick, ms); };
  function live(){ if(!active || N.quiet || !active.exercises.length) return null; const done = x => x.sets.filter(s => s.done && isMainSet(s)), all = active.exercises;
    let xi = 0, at = 0; all.forEach((x, i) => { const a = Math.max(0, ...x.sets.map(s => s.done && +s.at || 0)); if(a > at){ at = a; xi = i; } });
    const over = x => x.ended || (x.sets.length && x.sets.every(s => s.done || s.skip || s.auto)); if(at && over(all[xi])){ const n = all.findIndex((x, i) => i > xi && !over(x)); if(n > 0) xi = n; }
    const x = all[xi], D = done(x), l = D[D.length - 1], main = x.sets.filter(s => isMainSet(s) && !s.auto), of = Math.max(main.length, D.length), nx = main.find(s => !s.done) || l || {}, show = l || nx;
    return { name: '', since: active.clock0 || Date.parse(active.start) || Date.now(), heads: headsOf(all), ex: x.exId, n: exName(x.exId), set: Math.min(of, D.length + (over(x) ? 0 : 1)), of, kg: +show.w || 0, r: +show.r || 0, left: all.filter(z => !over(z)).length }; }
  async function tick(){ clearTimeout(T); if(!joined() || busy || document.visibilityState === 'hidden') return; busy = true; last = Date.now();
    try{ const l = live(), r = await HUB().do('beat', { ...(l || N.live ? { live: l } : {}), got: N.got || 0 }); if(!!l !== !!N.live) keep({ live: !!l });
      if(r.msgs.length){ keep({ got: Math.max(N.got || 0, ...r.msgs.map(m => m.id)) }); r.msgs.forEach(m => LINE.push(m)); wantFaces(r.msgs.map(m => m.from)); nextMsg(); }
      NEWS = r.news; dot(r.asks); if(due().length) await flush();
      if(!N.people || hubOpen() || r.asks !== people().filter(p => p.state === 'waiting').length){ const ch = await pull(); dot(); if(ch) patch(); askNow(); }
      if(Date.now() - cardAt > 6e5 || !N.card){ await pushCard(); cardAt = Date.now(); }
      if(NEWS && atFeed()) await loadFeed(); }
    catch(e){ if(e.code === 'hub_join'){ HUB().out(); sync(); } }
    busy = false; plan(active ? 20e3 : hubOpen() ? 45e3 : 180e3); }
  const dot = (asks = people().filter(p => p.state === 'waiting').length) => { const b = document.querySelector('#rail [data-tab="profile"]'); if(!b) return; let d = b.querySelector('.hbdot'); const yes = joined() && (asks > 0 || NEWS > 0);
    if(yes && !d){ d = document.createElement('i'); d.className = 'hbdot'; b.appendChild(d); } if(d) d.hidden = !yes; };
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') plan(Date.now() - last > 5000 ? 300 : 5000); });

  // ---------- a post ----------
  const loads = xs => xs.map(x => ({ x, mu: RecoveryCore.muOf(exById(x.exId)), n: x.sets.filter(s => s.done && isMainSet(s)).length }));
  function headsOf(xs){ const o = {}; loads(xs).forEach(({ mu, n }) => { if(mu && n) Object.entries(mu).forEach(([h, p]) => { o[h] = Math.round(((o[h] || 0) + n * p / 100) * 10) / 10; }); }); return o; }
  const spread = l => { const a = l.map(s => +s.r || 0), lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? String(lo) : `${lo}-${hi}`; };
  // the exercises in the order they were done (the first set of each); a workout from before sets kept their time stays as it is
  function inOrder(ses){ const at = x => Math.min(...mainSets(x).map(s => +s.at || NaN)), l = ses.exercises.filter(x => mainSets(x).length).map(x => ({ x, at: at(x) })); if(l.every(z => z.at > 0)) l.sort((a, b) => a.at - b.at); return l.map(z => z.x); }
  // what was really done, ready to be saved by a friend: no name of the plan goes along, its new owner names it
  function didPack(ses, list){ const xs = list.slice(0, 30), plain = sesTplRows({ exercises: xs }), rows = xs.map(x => { const d = mainSets(x), r = spread(d); return isCardio(x.exId) ? { exId: x.exId, sets: d.length, reps: r } : { ...plain.shift(), ...(r === '0' ? {} : { reps: r }) }; });
    try{ const c = wkPack({ name: '', type: inferDayType(ses.exercises), exercises: rows }, wkOwn); return c.length <= 6000 ? c : ''; }catch(e){ return ''; } }
  function bodyOf(ses){ const pr = new Set((ses.prs || []).map(p => p.exId));
    const list = inOrder(ses), ex = list.map(x => { const d = mainSets(x), cur = smVolOf(d), h = exHistory(x.exId, ses.id).filter(z => z.start < ses.start), prev = h.length ? smVolOf(h[h.length - 1].sets) : 0;
      return { id: x.exId, n: exName(x.exId), s: d.length, r: spread(d), w: isCardio(x.exId) ? 0 : Math.max(0, ...d.map(s => +s.w || 0)), up: prev > 0 && !isCardio(x.exId) ? Math.round((cur - prev) / prev * 100) : 0, pr: pr.has(x.exId) }; }).slice(0, 30);
    return { kind: 'workout', name: '', mins: ses.mins, vol: ses.vol, sets: ex.reduce((a, x) => a + x.s, 0), prs: (ses.prs || []).length, heads: headsOf(ses.exercises), ex, plan: didPack(ses, list) }; }
  function planBody(tp){ const xs = tp.exercises.map(e => ({ exId: e.exId, sets: Array.from({ length: +e.sets || 3 }, () => ({ done: true, type: 'N' })) }));
    return { kind: 'plan', name: tp.name, mins: 0, vol: 0, sets: xs.reduce((a, x) => a + x.sets.length, 0), prs: 0, heads: headsOf(xs), ex: tp.exercises.slice(0, 30).map(e => ({ id: e.exId, n: exName(e.exId), s: +e.sets || 3, r: String(e.reps || ''), w: 0, up: 0, pr: false })), plan: wkPack(tp, wkOwn) }; }
  // a built-in exercise is named in this phone's language, a friend's own one as they called it
  let LIB = null; const exn = x => { LIB = LIB || new Set(EX().filter(e => !e.custom).map(e => e.id)); return x.id && LIB.has(x.id) ? exName(x.id) : x.n || t('wsOwnEx'); };
  const ago = at => { const s = (Date.now() - at) / 1000; return s < 60 ? t('hbNow') : s < 3600 ? t('hbMin', { n: Math.floor(s / 60) }) : s < 86400 ? t('hbHour', { n: Math.floor(s / 3600) }) : s < 7 * 86400 ? t('hbDay', { n: Math.floor(s / 86400) }) : fmtDate(new Date(at).toISOString()); };
  const num = n => Number(n || 0).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB');
  let UIDN = 0; const mapSvg = (heads, max) => recoveryAnatomySVG({ sex: raSex(profile.sex), view: 'both', colorsByHead: raExerciseCols(heads, HEAD_COL), idPrefix: 'hb' + (++UIDN), maxWidth: max || 250, label: t('hbMapL') });
  const P = new Map(), PH = new Map();   // posts by id · their photos
  let FEED = null, MORE = false, feedBusy = false; const saveFeed = () => { if(!solo()) big().putCold('hub:feed', FEED); };

  const tile = (v, l) => `<div class="hbt"><b>${v}</b><small>${esc(l)}</small></div>`;
  const tiles = b => `<div class="hbtiles">${b.mins ? tile(`${b.mins}<em>${esc(t('minU'))}</em>`, t('smTime')) : ''}${b.vol ? tile(`${num(b.vol)}<em>kg</em>`, t('smVolL')) : ''}${tile(b.sets, t('smSetsL'))}${tile(b.ex.length, t('exercises'))}</div>`;
  const slides = (p, shot) => { const b = p.body, plan = b.kind === 'plan', rows = b.ex.slice(0, 8), more = b.ex.length - rows.length;
    return `<div class="hbsw" data-noswipe tabindex="0" aria-label="${esc(plan ? b.name : t('hbWorkout'))}">
      <div class="hbsl">${plan ? `<h3 class="hbname">${esc(b.name)}</h3>` : ''}<div class="hbmap" data-hbmap="${esc(JSON.stringify(b.heads))}"></div>
        <div class="hbplan">${rows.map(x => `<span><i>${esc(exn(x))}</i><b>${x.s} × ${esc(x.r || '–')}</b></span>`).join('')}${more > 0 ? `<span class="hbmore1">${esc(t('hbMoreEx', { n: more }))}</span>` : ''}</div></div>
      ${plan ? '' : `<div class="hbsl hbhl">${tiles(b)}<div class="hbrows">${b.ex.map(x => `<div class="hbrow"><span>${esc(exn(x))}</span>${x.pr ? `<em class="hbpr" title="${esc(t('hbRecord'))}">${svgIcon('trophy', 15, 2.2)}<span class="achsr">${esc(t('hbRecord'))}</span></em>` : ''}${x.w ? `<small>${fmt(x.w)} kg</small>` : ''}<b class="${x.up < 0 ? 'dn' : x.up > 0 ? 'up' : ''}">${x.up ? (x.up > 0 ? '+' : '−') + Math.abs(x.up) + '%' : ''}</b></div>`).join('')}</div></div>`}
      ${p.photo || shot ? `<div class="hbsl hbphs"${shot ? '' : ` data-hbphoto="${esc(p.id)}"`}>${shot ? `<img src="${shot}" alt="">` : PH.has(p.id) ? `<img src="${PH.get(p.id)}" alt="">` : ''}</div>` : ''}</div>`; };
  const nSlides = (p, shot) => (p.body.kind === 'plan' ? 1 : 2) + (p.photo || shot ? 1 : 0);
  const dots = n => n < 2 ? '' : `<span class="hbdots" aria-hidden="true">${'<i class="on"></i>' + '<i></i>'.repeat(n - 1)}</span>`;
  function by(p){ if(!p.bumps) return ''; const names = [...(p.mine ? [myName()] : []), ...p.who.map(w => w.name)].slice(0, 2), left = p.bumps - names.length; if(!names.length) return '';
    return `<button type="button" class="hbby" data-hb="bumps"><span class="hbfaces">${[...(p.mine ? [{ id: myId(), name: '' }] : []), ...p.who].slice(0, 3).map(w => av(w, 'xs')).join('')}</span><span>${esc(left > 0 ? t('hbBy2', { n: names.join(', '), m: left }) : t('hbBy', { n: names.join(', ') }))}</span></button>`; }
  const foot = p => `<div class="hbact"><button type="button" class="hbbump${p.mine ? ' on' : ''}" data-hb="bump" aria-pressed="${p.mine}" aria-label="${esc(t('hbBump'))}">${ic(FIST, 22)}<span>${esc(t(p.mine ? 'hbBumpOn' : 'hbBumpB'))}</span><b>${p.bumps || ''}</b></button>
      <button type="button" class="hbic" data-hb="talk" aria-label="${esc(t('hbComments'))}">${ic(TALK, 25)}<b>${p.comments || ''}</b></button>${!p.own && p.body.plan ? `<button type="button" class="hbsave" data-hb="save">${gymIco('card', 18, 1.8)}<span>${esc(t(p.body.kind === 'plan' ? 'hbSave' : 'hbTake'))}</span></button>` : p.own && p.body.plan ? `<button type="button" class="hbsave" data-hb="qr">${gymIco('qr', 18, 1.8)}<span>${esc(t('hbQrB'))}</span></button>` : '<i class="hbgap"></i>'}</div>
    ${by(p)}${p.caption ? `<p class="hbcap"><b>${esc(nm(p.by))}</b> ${esc(p.caption)}</p>` : ''}
    ${p.last ? `<button type="button" class="hblast" data-hb="talk">${p.comments > 1 ? `<small>${esc(t('hbAllC', { n: p.comments }))}</small>` : ''}<span><b>${esc(p.last.name)}</b> ${esc(p.last.text)}</span></button>` : ''}`;
  function post(p){ P.set(p.id, p); const b = p.body, gone = !b || !Array.isArray(b.ex); if(gone) return '';
    return `<article class="hbpost" data-hbpost="${esc(p.id)}"><header class="hbph"><button type="button" class="hbwho" data-hb="who" data-id="${esc(p.by.id)}">${av(p.by, training(byId(p.by.id)) ? 'live' : '')}<span><b>${esc(nm(p.by))}</b><small>${esc(ago(p.at))}${b.kind === 'plan' ? ' · ' + esc(t('hbPlanTag')) : ''}</small></span></button>
      ${b.prs ? `<span class="hbrec">${svgIcon('trophy', 16, 2)}${esc(b.prs > 1 ? t('hbRecords', { n: b.prs }) : t('hbRecord'))}</span>` : ''}<button type="button" class="hbdotsb" data-hb="more" aria-label="${esc(t('hbOptions'))}">${ic(DOTS)}</button></header>
      ${slides(p)}${dots(nSlides(p))}<div class="hbfoot">${foot(p)}</div></article>`; }
  // what is far off the screen is drawn when it comes near: a body map is a big drawing, a photo is a download
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ io.unobserve(e.target); fill(e.target); } }), { rootMargin: '700px 0px' }) : null;
  const watch = box => box.querySelectorAll('.hbpost,.hbtile').forEach(e => io ? io.observe(e) : fill(e));
  function fill(el){ el.querySelectorAll('[data-hbmap]').forEach(m => { if(!m.firstChild) try{ m.innerHTML = mapSvg(JSON.parse(m.dataset.hbmap), m.closest('.hbtile') ? 130 : 0); }catch(e){} }); const f = el.querySelector('[data-hbphoto]'); if(f && !f.firstChild) photo(f.dataset.hbphoto).then(u => { document.querySelectorAll(`[data-hbphoto="${CSS.escape(f.dataset.hbphoto)}"]`).forEach(x => { if(!x.firstChild && u) x.innerHTML = `<img src="${u}" alt="">`; }); }); }
  async function photo(id){ if(PH.has(id)) return PH.get(id); let u = await big().getCold('hub:ph:' + id);
    if(!u) try{ const r = await HUB().get('photo', { id }); if(!B64.test(r.img || '')) return ''; u = JPG + r.img; keepPhoto(id, u); }catch(e){ return ''; }
    PH.set(id, u); return u; }
  function keepPhoto(id, u){ PH.set(id, u); if(solo()) return; big().putCold('hub:ph:' + id, u); const l = [...(N.ph || []).filter(x => x !== id), id]; while(l.length > 24) big().delCold('hub:ph:' + l.shift()); keep({ ph: l }); }
  function refoot(p){ document.querySelectorAll(`[data-hbpost="${CSS.escape(p.id)}"]`).forEach(a => { const f = a.querySelector('.hbfoot'); if(f) f.innerHTML = foot(p); }); }
  const slideDots = s => { const i = Math.round(s.scrollLeft / (s.clientWidth || 1)), a = s.closest('.hbpost, .hbprev'); if(a) a.querySelectorAll('.hbdots i').forEach((d, k) => d.classList.toggle('on', k === i)); };
  document.addEventListener('scroll', e => { if(e.target.classList && e.target.classList.contains('hbsw')) slideDots(e.target); }, true);

  async function loadFeed(more){ if(!joined() || feedBusy) return; if(due().length) flush(); feedBusy = true;
    try{ const l = more && FEED && FEED.length ? FEED[FEED.length - 1].at : null, r = await HUB().get('feed', l ? { before: l } : null), had = new Set((FEED || []).map(p => p.id));
      const same = !more && JSON.stringify(FEED) === JSON.stringify(r.posts); FEED = more ? [...FEED, ...r.posts.filter(p => !had.has(p.id))] : r.posts; MORE = r.more; if(!more){ NEWS = 0; dot(); saveFeed(); }
      wantFaces(FEED.flatMap(p => [p.by, ...p.who])); feedBusy = false; if(!same || more) drawFeed(more ? r.posts : null); else drawFeed(null, true); }
    catch(e){ feedBusy = false; if(e.code === 'hub_join'){ HUB().out(); draw(); } else if(!FEED || !FEED.length) drawFeed(null, false, e.message); } }

  // ---------- the page: Feed, Leaderboards, Profile ----------
  const TABS = ['feed', 'boards', 'me'], tab = () => TABS.includes(ui.hubTab) ? ui.hubTab : 'feed';
  const atFeed = () => location.hash === '#profile' && tab() === 'feed' && !document.querySelector('.overlay.open');
  function chrome(yes){ const pg = $('pgProfile'); pg.classList.toggle('hubon', yes); $('hbTabs').classList.toggle('hide', !yes); $('hbTrophy').classList.toggle('hide', !yes); pg.querySelector('.stkbub').classList.toggle('hide', !yes); $('hbDate').classList.toggle('hide', !yes);
    if(!yes) return; $('hbDate').textContent = hubDate(); $('hbTabs').querySelectorAll('[data-hbtab]').forEach(b => { const o = b.dataset.hbtab === tab(); b.classList.toggle('on', o); b.setAttribute('aria-selected', String(o)); }); }
  const draw = () => { if($('pgProfile') && !$('pgProfile').classList.contains('hide')) renderProfile(); };
  let drawn = '';
  /** js/profile.js renderProfile(): → true when this page drew itself. parts: the pieces of today's page */
  function page(box, parts){ if(!on()){ if($('pgProfile').classList.contains('hubon')) chrome(false); drawn = ''; return false; } chrome(true); const k = tab();
    if(k === 'boards'){ setHTML(box, `<div class="hbboards">${parts.boards()}</div>`); box._h = null; lbCarMount(); }
    else if(k === 'me'){ box._h = null; box.innerHTML = meCard() + `<div class="pfacts"><button class="btn pfshare" type="button" id="pfShare">${svgIcon('share', 18, 2.2)}<span>${esc(t('pfShare'))}</span></button></div>` + parts.ranks() + (joined() ? `<h3 class="pfh">${svgIcon('image', 22, 2)}<span>${esc(t('hbYours'))}</span></h3><div class="hbgrid" id="hbMine"></div>` : '') + parts.stats(); if(joined()) grid('hbMine', myId()); }
    else if(!joined()){ box._h = null; box.innerHTML = welcome(); }
    else { if(drawn !== 'feed' || !$('hbFeed')){ box._h = null; box.innerHTML = `<div class="hbrow1" id="hbPeople" role="list"></div>${solo() ? `<p class="hbsolo">${esc(t('hbSolo'))}</p>` : ''}<div id="hbFeed"></div>`; } drawPeople(); drawFeed(); if(drawn !== 'feed'){ if(!FEED) big().getCold('hub:feed').then(l => { if(!FEED && Array.isArray(l) && joined()){ FEED = l; drawFeed(); } }); loadFeed(); plan(400); } }
    drawn = joined() ? k : k + '0'; return true; }
  // who trains right now: also around the pictures in the feed
  const rings = () => document.querySelectorAll('.hbwho[data-id] .hbav').forEach(e => e.classList.toggle('live', training(byId(e.dataset.hbface))));
  const patch = () => { if(location.hash !== '#profile' || !on()) return; rings(); if(tab() === 'feed' && $('hbPeople')) drawPeople(); else if(tab() === 'boards') draw(); if($('ovHbLive').classList.contains('open')) drawLive(); if($('ovHbAdd').classList.contains('open')) drawPeopleIn(); };
  function pick(k){ if(!TABS.includes(k)) return; Phone.haptic(); const pg = $('pgProfile'); if(k === tab()){ pg.scrollTo({ top: 0, behavior: 'smooth' }); if(k === 'feed'){ loadFeed(); plan(200); } return; } ui.hubTab = k; saveUI(); drawn = ''; renderProfile(); pg.scrollTop = 0;
    const b = $('pfBody'); if(b.animate) b.animate(reducedMotion() ? [{ opacity: .4 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translate3d(0,8px,0)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }); }
  function welcome(){ const h = hs(), line = (i, k) => `<li>${svgIcon(i, 22, 2)}<span>${esc(t(k))}</span></li>`, shut = h && h.joined && !h.open;
    return `<div class="hbwel"><img src="icon-192.png" width="104" height="104" alt=""><h2>${esc(t('hbWelT'))}</h2><p>${esc(t(shut ? 'srv_hub_off' : Server.signedIn() ? 'hbWelIn' : 'hbWelS'))}</p>
      <ul class="hbwl">${line('users', 'hbW1')}${line('workouts', 'hbW2')}${line('trophy', 'hbW3')}</ul>${shut ? '' : Server.under16() ? `<p class="hint warn">${esc(t('hb16'))}</p>` : Server.signedIn() ? `<button type="button" class="btn primary" data-hb="join">${esc(t('hbGo'))}</button>` : Acc.gBtn('hub')}
      <small>${esc(t('hbRest'))}</small></div>`; }
  function drawPeople(){ const el = $('hbPeople'); if(!el) return; const l = friends().sort((a, b) => training(b) - training(a) || a.name.localeCompare(b.name)), w = people().filter(p => p.state === 'waiting');
    setHTML(el, (solo() ? `<button type="button" class="hbp${active ? ' live' : ''}" role="listitem" data-hb="who" data-id="me">${av({ id: 'me', name: '' }, 'big' + (active ? ' live' : ''))}${active ? `<em>${esc(t('hbTraining'))}</em>` : ''}<small>${esc(myName())}</small></button>` : '') + (w.length ? `<button type="button" class="hbp ask" role="listitem" data-hb="asks"><span class="hbav big">${svgIcon('users', 24, 2)}<i class="hbn">${w.length}</i></span><small>${esc(t('hbAsks'))}</small></button>` : '')
      + l.map(p => { const y = training(p); return `<button type="button" class="hbp${y ? ' live' : ''}" role="listitem" data-hb="${y ? 'live' : 'who'}" data-id="${esc(p.id)}">${av(p, 'big' + (y ? ' live' : ''))}${y ? `<em>${esc(t('hbTraining'))}</em>` : ''}<small>${esc(p.name)}</small></button>`; }).join('')
      + `<button type="button" class="hbp add" role="listitem" data-hb="add"><span class="hbav big">${svgIcon('plus', 24, 2.4)}</span><small>${esc(t('hbAdd'))}</small></button>`); }
  function drawFeed(added, light, err){ const el = $('hbFeed'); if(!el || tab() !== 'feed') return; const l = (FEED || []).filter(p => !hidden(p.id) && p.body);
    if(light){ l.forEach(p => { const a = el.querySelector(`[data-hbpost="${CSS.escape(p.id)}"] .hbwho small`); if(a) a.textContent = ago(p.at) + (p.body.kind === 'plan' ? ' · ' + t('hbPlanTag') : ''); }); return; }
    const end = MORE ? `<button type="button" class="btn hbmoreb" data-hb="older">${esc(t('hbOlder'))}</button>` : '';
    if(added && el.querySelector('.hbpost')){ const b = el.querySelector('.hbmoreb'); if(b) b.remove(); el.insertAdjacentHTML('beforeend', added.filter(p => !hidden(p.id)).map(post).join('') + end); watch(el); return; }
    el.innerHTML = l.length ? l.map(post).join('') + end : !FEED && !err ? `<p class="pfempty hbwait">${esc(t('hbLoading'))}</p>`
      : solo() && !err ? `<div class="hbnone">${ic(FIST, 40)}<b>${esc(t('hbNoPosts'))}</b><p>${esc(t('hbSoloNone'))}</p><button type="button" class="btn" data-hb="share">${esc(t('pfShare'))}</button></div>`
      : `<div class="hbnone">${ic(FIST, 40)}<b>${esc(err ? t('hbNoLoad') : t(friends().length ? 'hbNoPosts' : 'hbNoFriends'))}</b><p>${esc(err || t(friends().length ? 'hbNoPostsS' : 'hbNoFriendsS'))}</p>${err ? `<button type="button" class="btn" data-hb="again">${esc(t('hbAgain'))}</button>` : friends().length ? '' : `<button type="button" class="btn primary" data-hb="add">${esc(t('hbAddT'))}</button>`}</div>`; watch(el); }
  function meCard(){ const v = Streak.view(), live = active ? 'live' : sessions.some(s => s.date === todayKey()) ? 'today' : '', j = joined();
    return `<div class="pfcard hbme"><div class="hbme1"><div class="pfme ${live}"><button class="pfav" type="button" data-pfphoto aria-label="${esc(t('stProfile'))}">${avatarHtml() || svgIcon('user', 34, 1.8)}</button></div>${tile(num(sessions.length), t('hbWorkouts'))}${j && !solo() ? tile(num(friends().length), t('hbFriends')) : tile(num(v.best), t('hbBest'))}${tile(num(Ach.count()), t('achBtn'))}</div>
      <div class="hbme2"><b>${esc(myName())}</b>${live === 'today' ? `<small>${esc(t('hbToday'))}</small>` : ''}${j && !solo() ? `<button type="button" class="btn" data-hb="add">${gymIco('qr', 18, 2)}<span>${esc(t('hbMyCode'))}</span></button>` : ''}</div></div>`; }
  // small tiles of somebody's posts; a tap opens the post
  async function grid(id, who){ const el = () => $(id), have = [...P.values()].filter(p => p.by.id === who).sort((a, b) => b.at - a.at), show = l => { const e = el(); if(!e) return; e.innerHTML = l.length ? l.map(p => { P.set(p.id, p); return `<button type="button" class="hbtile" data-hb="open" data-hbpost="${esc(p.id)}"><div class="hbmap" data-hbmap="${esc(JSON.stringify(p.body.heads))}"></div><b>${esc(p.body.kind === 'plan' ? p.body.name : t('hbWorkout'))}</b><small>${esc(ago(p.at))}</small><span>${ic(FIST, 18)}${p.bumps}</span></button>`; }).join('') : `<p class="pfempty">${esc(t(who === myId() ? 'hbYoursNone' : 'hbTheirsNone'))}</p>`; watch(e); };
    if(have.length) show(have.slice(0, 10)); else if(el()) el().innerHTML = `<p class="pfempty">${esc(t('hbLoading'))}</p>`;
    try{ const r = await HUB().get('feed', { of: who }); wantFaces(r.posts.flatMap(p => p.who)); show(r.posts.filter(p => p.body)); }catch(e){ if(!have.length && el()) el().innerHTML = `<p class="pfempty">${esc(e.message)}</p>`; } }

  // ---------- joining ----------
  let NAME = 'join';   // what the username window is for: 'join' | 'name'
  const NAME_OK = /^[\p{L}\p{N}][\p{L}\p{M}\p{N}._]{2,19}$/u;
  /** from the welcome card, and right after a Google sign-in that began there */
  function start(){ const h = hs(); if(!Server.signedIn() || !h || h.joined) return draw(); if(Server.under16()) return toast(t('hb16'), undefined, undefined, 'warning'); if(!h.open) return toast(t('srv_hub_off'), undefined, undefined, 'warning');
    $('hbOkList').innerHTML = ['hbC1', 'hbC2', 'hbC3', 'hbC4', 'hbC5', 'hbC6', 'hbC7'].map(k => `<li>${esc(t(k))}</li>`).join(''); $('hbOkMore').innerHTML = Acc.policy(); open('ovHbOk'); }
  function nameWin(why){ NAME = why; const h = hs() || {}, sug = String(h.name || profile.name || '').normalize('NFC').replace(/\s+/g, '_').replace(/[^\p{L}\p{M}\p{N}._]/gu, '').slice(0, 20); $('hbNameIn').value = sug; $('hbNameFace').innerHTML = avatarHtml() || svgIcon('user', 40, 1.8); $('hbNameGo').textContent = t(why === 'join' ? 'hbGo' : 'save'); nameSay(); open('ovHbName'); }
  function nameSay(){ const v = $('hbNameIn').value.trim(), good = NAME_OK.test(v); $('hbNameSay').textContent = good ? t('hbNameOk') : t('hbNameRule'); $('hbNameSay').classList.toggle('good', good); $('hbNameGo').disabled = !good; }
  async function nameGo(b){ const v = $('hbNameIn').value.trim(); if(!NAME_OK.test(v)) return; b.disabled = true;
    try{ if(NAME === 'join'){ await HUB().join(v); keep({ user: myId(), has: true }); close('ovHbName'); close('ovHbOk'); drawn = ''; sync(); Phone.haptic(); await pull().catch(() => {}); draw(); addWin(true); pushCard().catch(() => {}); }
      else { await HUB().rename(v); close('ovHbName'); pull().catch(() => {}); draw(); Acc.sync(); toast(t('hbNamed'), undefined, undefined, 'saved'); } }
    catch(e){ wrong(e); } b.disabled = false; }
  async function agree(b){ const h = hs(); if(!h) return; if(!h.was) return nameWin('join'); b.disabled = true; try{ await HUB().join(h.name); keep({ user: myId(), has: true }); close('ovHbOk'); drawn = ''; sync(); }catch(e){ wrong(e); } b.disabled = false; }
  async function leave(){ if(!(await ask(t('hbLeaveAsk'), t('hbLeave')))) return; try{ await HUB().leave(); wipe(); keep({ has: true }); drawn = ''; dot(); draw(); Acc.sync(); toast(t('hbLeft'), undefined, undefined, 'saved'); }catch(e){ wrong(e); } }
  /** Settings › Account (js/account.js draw) */
  function settingsPart(){ const h = hs(); if(!h || !(h.joined || h.was)) return ''; const b = (w, k) => `<div class="actions"><button type="button" class="btn" data-hb="${w}">${esc(t(k))}</button></div>`;
    return `<label>${esc(t('tabProfile'))}</label><p class="hint">${esc(t('hbSet', { n: `${h.name}#${h.code}` }))}</p>${h.joined && h.open ? b('rename', 'hbRename') + b('quiet', N.quiet ? 'hbLoud' : 'hbQuiet') : ''}${b('leave', 'hbLeave')}`; }

  // ---------- friends: codes, requests ----------
  const codeOf = () => { const h = hs() || {}; return { name: h.name || '', code: h.code || '' }; }, QR = c => `FT1~${wkEsc(c.name)}~${c.code}`;
  const scanCode = s => { const m = String(s || '').trim().match(/^FT(\d+)~([^~]{1,120})~([A-Za-z0-9]{5})$/); return m ? { name: wkUnesc(m[2]), code: m[3].toUpperCase() } : null; };
  function addWin(first){ const c = codeOf(); $('hbQr').innerHTML = wkQRSvg(QR(c)); $('hbCode').innerHTML = `${esc(c.name)}<em>#${esc(c.code)}</em>`; $('hbInName').value = $('hbInCode').value = ''; $('hbAddTop').textContent = first ? t('hbReady') : ''; drawPeopleIn(); open('ovHbAdd'); pull().then(ch => { if(ch) patch(); drawPeopleIn(); }, () => {}); }
  function drawPeopleIn(){ const g = (k, st, btn, lab) => { const l = people().filter(p => p.state === st); return l.length ? `<h3 class="pop-dl">${esc(t(k))}</h3>` + l.map(p => `<div class="hbline">${av(p, 'sm')}<b>${esc(p.name)}</b><button type="button" class="btn" data-hb="${btn}" data-id="${esc(p.id)}">${esc(t(lab))}</button></div>`).join('') : ''; };
    setHTML($('hbAddMore'), g('hbAsks', 'waiting', 'asks', 'hbSee') + g('hbSent', 'asked', 'unask', 'hbTakeBack') + g('hbBlocked', 'blocked', 'unblock', 'hbUnblock')); }
  let ASKQ = null;   // the window on a person: { p, how: 'ask' (their request) | 'add' (found by code), name, code }
  function askWin(q){ ASKQ = q; const add = q.how === 'add', n = q.p.name; $('hbAskT').textContent = t(add ? 'hbAddOne' : 'hbAskT'); $('hbAskBody').innerHTML = `${av(q.p, 'huge live')}<h3>${esc(t(add ? 'hbAddQ' : 'hbAskQ', { n }))}</h3><p>${esc(t(add ? 'hbAddS' : 'hbAskS'))}</p>`; $('hbAskNo').classList.toggle('hide', add); $('hbAskYes').textContent = t(add ? 'hbAddOne' : 'hbAccept'); wantFaces([q.p]); open('ovHbAsk'); }
  const nextAsk = () => { const p = people().find(x => x.state === 'waiting'); if(p) askWin({ p, how: 'ask' }); else { close('ovHbAsk'); ASKQ = null; } };
  /** a new request shows itself once, when nothing else is going on */
  function askNow(){ const w = people().filter(p => p.state === 'waiting' && !(N.told || []).includes(p.id)); if(!w.length || active || !ui.setupDone || document.querySelector('.overlay.open')) return; keep({ told: [...(N.told || []), ...w.map(p => p.id)].slice(-50) }); askWin({ p: w[0], how: 'ask' }); }
  async function found(name, code){ if(!joined()) return toast(t('hbFirst'), undefined, undefined, 'warning'); const r = await HUB().do('find', { name, code });
    if(r.state === 'friend') return toast(t('hbAlready', { n: r.name })); if(r.state === 'asked') return toast(t('hbAskedAl', { n: r.name })); if(r.state === 'waiting') return askWin({ p: r, how: 'ask' }); askWin({ p: r, how: 'add', name, code }); }
  async function findGo(b){ let name = $('hbInName').value.trim(), code = $('hbInCode').value.trim(); const m = name.match(/^(.+)#([A-Za-z0-9]{5})$/); if(m){ name = m[1]; code = m[2]; } code = code.replace(/^#/, ''); if(!name || !code) return toast(t('hbBoth'), undefined, undefined, 'choose'); b.disabled = true; try{ await found(name, code); }catch(e){ wrong(e); } b.disabled = false; }
  async function answer(yes, b){ const q = ASKQ; if(!q) return; b.disabled = true;
    try{ if(q.how === 'add'){ const r = await HUB().do('ask', { name: q.name, code: q.code }); ASKQ = null; close('ovHbAsk'); toast(t(r.state === 'friend' ? 'hbNowF' : 'hbAsked', { n: r.name }), undefined, undefined, 'saved'); $('hbInName').value = $('hbInCode').value = ''; await pull().catch(() => {}); patch(); drawPeopleIn(); }
      else { await HUB().do('friend', { id: q.p.id, what: yes ? 'accept' : 'remove' }); if(yes){ Phone.haptic(); toast(t('hbNowF', { n: q.p.name }), undefined, undefined, 'saved'); } await pull().catch(() => {}); dot(); patch(); drawPeopleIn(); nextAsk(); if(yes) loadFeed(); } }
    catch(e){ wrong(e); if(e.code === 'hub_gone'){ await pull().catch(() => {}); nextAsk(); } } b.disabled = false; }
  async function link(id, what){ await HUB().do('friend', { id, what }); await pull().catch(() => {}); if(what !== 'unmute' && FEED){ if(what !== 'unblock') FEED = FEED.filter(p => p.by.id !== id); drawFeed(); } dot(); patch(); drawPeopleIn(); }

  // ---------- a friend's profile, Compare ----------
  let WHO = null, FT = 'posts';
  const cmpRanks = l => l.map(r => ({ exId: r.id, n: r.rn, tier: r.tier, name: exn(r), label: tierName(r.rn) }));
  function friendWin(id){ if(id === myId()){ document.querySelectorAll('.overlay.open').forEach(o => close(o.id)); pick('me'); return; } const p = byId(id); if(!p || p.state !== 'friend') return; WHO = id; FT = 'posts'; drawFriend(); open('ovHbFriend'); grid('hbTheirs', id); }
  function liveLine(p){ const l = p.live, n = exn({ id: l.ex, n: l.n }); return l.of ? t('hbSetOf', { n, a: l.set, b: l.of }) : n; }
  function drawFriend(){ const p = byId(WHO); if(!p) return; const c = p.card || {}, y = training(p), rk = cmpRanks((c.ranks || []).slice(0, 3));
    $('hbFrT').innerHTML = mqHtml(esc(p.name));
    $('hbFrBody').innerHTML = `<div class="pfcard hbme"><div class="hbme1">${av(p, 'huge' + (y ? ' live' : ''))}${tile(num(c.workouts), t('hbWorkouts'))}${tile(num(c.ach), t('achBtn'))}<div class="hbt"><b class="hbflame">${flameIcon(c.streak || 0, 18)}${num(c.streak)}</b><small>${esc(t('hbStreak'))}</small></div></div>
        <button type="button" class="btn primary" data-hb="cmp">${svgIcon('scale', 18, 2)}<span>${esc(t('hbCompare'))}</span></button></div>
      ${y ? `<div class="pfcard hbnow"><i></i><span><b>${esc(t('hbNowT'))}</b><small>${esc(liveLine(p))}</small></span><button type="button" class="btn" data-hb="live" data-id="${esc(p.id)}">${esc(t('hbMsg'))}</button></div>` : ''}
      ${rk.length ? `<div class="pfcard pfpr pfrkfull tr-${esc(rk[0].tier)}"><small class="pflab">${colorIcon('medal', 20)}${esc(t('pfHighRank'))}</small><div class="pfrkrow">${rk.map(r => `<span class="pfrkslot tr-${esc(r.tier)}">${rankMini(r, 64)}<b class="hbrkex">${esc(r.name)}</b><b class="pfrkname">${esc(r.label)}</b></span>`).join('')}</div></div>` : ''}
      <div class="seg" id="hbFrSeg" role="tablist">${[['posts', 'hbWorkouts'], ['stats', 'pfStats']].map(([k, s]) => `<button type="button" role="tab" data-hb="frtab" data-v="${k}" class="${FT === k ? 'on' : ''}">${esc(t(s))}</button>`).join('')}</div>
      <div class="hbgrid${FT === 'posts' ? '' : ' hide'}" id="hbTheirs"></div><div class="hbgrid stats${FT === 'stats' ? '' : ' hide'}" id="hbStats">${statsOf(c)}</div>`; }
  const statsOf = c => { const l = c.lifts || {}, big3 = LB_LIFTS.every(id => l[id]) ? LB_LIFTS.reduce((a, id) => a + l[id].kg, 0) : 0;
    return [...LB_LIFTS.map(id => [exName(id), l[id] ? lbW(l[id].kg) : '–']), [t('stt_big3'), big3 ? lbW(big3) : '–'], [t('stt_streak'), num(c.best)], [t('stt_kg'), `${num(c.kg)} kg`]].map(([k, v]) => `<div class="pfstat"><small class="pfstt">${esc(k)}</small><b>${esc(v)}</b></div>`).join(''); };
  function cmpWin(){ const p = byId(WHO); if(!p) return; const c = p.card || {}, me = card(), mine = rankList(), theirs = cmpRanks(c.ranks || []), rows = []; let a = 0, b = 0, same = 0;
    const score = (x, y) => { if(x > y) a++; else if(y > x) b++; else same++; };
    // ranks: the exercises both have first, then what only one of them has
    const both = theirs.filter(r => mine.some(m => m.exId === r.exId)), only = [...theirs.filter(r => !both.includes(r)).slice(0, 2), ...mine.filter(m => !theirs.some(r => r.exId === m.exId)).slice(0, 2)];
    const plate = (r, win) => r ? `<span class="hbcp tr-${esc(r.tier)}${win ? ' hbwin' : ''}">${rankMini(r, 56)}<b class="pfrkname">${esc(r.label)}</b></span>` : `<span class="hbcp none"><i class="rkhole"></i><small>${esc(t('hbNoRank'))}</small></span>`;
    [...both, ...only].forEach(r => { const m = mine.find(x => x.exId === r.exId), o = theirs.find(x => x.exId === r.exId); if(m && o) score(m.n, o.n); const tf = m && tierFor(r.exId), nx = tf && tf.next;
      rows.push(`<div class="pfcard hbcr">${plate(m, m && o && m.n > o.n)}<span class="hbcm"><b>${esc(r.name)}</b>${nx && nx.kg != null ? `<em>+${fmt(nx.kg)} kg</em><small>${esc(t('hbTo', { r: nx.label }))}</small>` : ''}</span>${plate(o, m && o && o.n > m.n)}</div>`); });
    const line = (l, x, y, f) => { if(!x && !y) return ''; score(x || 0, y || 0); return `<div class="hbcl"><b class="${(x || 0) > (y || 0) ? 'hbwin' : ''}">${x ? f(x) : '–'}</b><span>${esc(l)}</span><b class="${(y || 0) > (x || 0) ? 'hbwin' : ''}">${y ? f(y) : '–'}</b></div>`; }, kg = (o, id) => o.lifts && o.lifts[id] ? o.lifts[id].kg : 0;
    const lines = LB_LIFTS.map(id => line(exName(id), kg(me, id), kg(c, id), lbW)).join('') + line(t('hbStreak'), me.streak, c.streak, num) + line(t('hbWorkouts'), me.workouts, c.workouts, num) + line(t('achBtn'), me.ach, c.ach, num);
    const I = { id: myId(), name: '' }; $('hbCmpBody').innerHTML = `<div class="pfcard hbcs"><span>${av(I, 'big')}<b>${esc(myName())}</b><small>${esc(t('hbAhead', { n: a }))}</small></span><span class="hbsc"><b>${a} : ${b}</b><small>${esc(t('hbSame', { n: same }))}</small></span><span>${av(p, 'big')}<b>${esc(p.name)}</b><small>${esc(t('hbAhead', { n: b }))}</small></span></div>${lines ? `<div class="pfcard hbcls">${lines}</div>` : ''}${rows.join('')}`; open('ovHbCmp'); }

  // ---------- a friend trains right now ----------
  let SENT = [];   // what was written in this window
  function liveWin(id){ const p = byId(id); if(!p) return; if(!training(p)) return friendWin(id); WHO = id; SENT = []; $('hbLvIn').value = ''; $('hbLvIn').placeholder = t('hbMsgTo', { n: p.name }); $('hbLvQ').innerHTML = ['hbQ1', 'hbQ2', 'hbQ3', 'hbQ4'].map(k => `<button type="button" class="btn" data-hb="quick">${esc(t(k))}</button>`).join(''); LV = ''; drawLive(); open('ovHbLive'); plan(1500); }
  let LV = '';
  function drawLive(){ const p = byId(WHO); if(!p) return; const y = training(p), l = p.live || {}; $('hbLvT').innerHTML = `<span class="hblvt">${av(p, 'sm' + (y ? ' live' : ''))}<span><b>${esc(p.name)}</b><small class="${y ? 'on' : ''}">${esc(y ? t('hbTrainMin', { n: Math.max(1, Math.round((Date.now() - l.since) / 60e3)) }) : t('hbDone'))}</small></span></span>`;
    const k = JSON.stringify([y, l.heads]); if(k !== LV){ LV = k; $('hbLvMap').innerHTML = y ? mapSvg(l.heads || {}, 300) : `<p class="pfempty">${esc(t('hbDoneS', { n: p.name }))}</p>`; }
    $('hbLvNow').innerHTML = y ? `<span><small>${esc(l.of ? t('hbSetN', { a: l.set, b: l.of }) : l.name || '')}</small><b>${esc(exn({ id: l.ex, n: l.n }))}</b></span><em>${l.r ? esc(`${l.kg ? fmt(l.kg) + ' kg × ' : ''}${l.r}`) : ''}</em>` : '';
    ['hbLvQ', 'hbLvForm'].forEach(i => $(i).classList.toggle('hide', !y)); $('hbLvSent').innerHTML = SENT.map(s => `<span class="hbbub">${esc(s)}</span>`).join('') + (SENT.length ? `<small>${svgIcon('check', 14, 2.6)}${esc(t('hbOnScreen', { n: p.name }))}</small>` : ''); }
  async function send(text){ text = String(text || '').trim().slice(0, 120); if(!text || !WHO) return; try{ await HUB().do('ping', { id: WHO, text }); Phone.haptic(); SENT = [...SENT, text].slice(-3); $('hbLvIn').value = ''; drawLive(); }catch(e){ wrong(e); if(e.code === 'hub_not_live'){ await pull().catch(() => {}); drawLive(); } } }

  // a friend's message: over whatever is open, also the running workout. Goes away by itself, by a flick up, or with a fist bump back
  let LINE = [], BAN = null, banT = 0;
  function nextMsg(){ if(BAN || !LINE.length) return; const m = LINE.shift(); let el = $('hbMsg'); if(!el){ el = document.createElement('div'); el.id = 'hbMsg'; el.className = 'hbmsg'; el.setAttribute('role', 'status'); document.body.appendChild(el);
      dragger(el, { axis: 'y', slop: 6, claim: (dx, dy) => dy < 0, start: () => { clearTimeout(banT); el.style.transition = 'none'; }, move: s => { el.style.transform = `translateY(${Math.min(0, s.dy).toFixed(1)}px)`; }, end: (s, ok) => { el.style.transition = ''; el.style.transform = ''; if(ok && (s.dy < -30 || s.vy < -.4)) msgOff(); else banT = setTimeout(msgOff, 5000); } }); }
    BAN = m; const mate = byId(m.from.id); el.innerHTML = `${av(m.from, 'md')}<span class="hbmt"><small>${esc(m.from.name)}, ${esc(ago(m.at))}</small><b>${esc(m.kind === 'bump' ? t('hbBumpBack') : m.text)}</b></span>${m.kind === 'msg' && mate ? `<button type="button" class="hbfist" data-hb="back" aria-label="${esc(t('hbBumpN', { n: m.from.name }))}">${ic(FIST, 24)}</button>` : m.kind === 'bump' ? `<span class="hbfist got">${ic(FIST, 24)}</span>` : ''}`;
    void el.offsetWidth; el.classList.add('in'); Phone.vibrate(40); clearTimeout(banT); banT = setTimeout(msgOff, 9000 + m.text.length * 40); }
  function msgOff(){ clearTimeout(banT); const el = $('hbMsg'); if(el) el.classList.remove('in'); setTimeout(() => { BAN = null; nextMsg(); }, 420); }
  async function bumpBack(b){ const m = BAN; if(!m) return; b.classList.add('on'); Phone.haptic(); jump(b); try{ await HUB().do('ping', { id: m.from.id, kind: 'bump' }); }catch(e){} clearTimeout(banT); banT = setTimeout(msgOff, 900); }
  // your fist comes from the left, theirs from the right, they meet inside the button
  function meet(b){ const a = b.querySelector('svg'); if(!a || !a.animate || reducedMotion()) return; const c = a.cloneNode(true), o = { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' }; c.classList.add('hbmeet'); b.appendChild(c);
    a.animate([{ transform: 'translateX(-9px) rotate(-10deg)' }, { transform: 'translateX(4px) scale(1.12)', offset: .45 }, { transform: 'none' }], o);
    c.animate([{ transform: 'translateX(44px) scaleX(-1) rotate(-10deg)', opacity: 0 }, { transform: 'translateX(20px) scaleX(-1) scale(1.12)', opacity: 1, offset: .45 }, { transform: 'translateX(30px) scaleX(-1)', opacity: 0, offset: .85 }, { transform: 'translateX(34px) scaleX(-1)', opacity: 0 }], o).finished.catch(() => {}).then(() => c.remove());
    b.querySelectorAll('span,b').forEach(x => x.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 460 }));   // the word comes after the fists, not under them
    b.animate([{ transform: 'none' }, { transform: 'none', offset: .4 }, { transform: 'scale(1.07)', offset: .55 }, { transform: 'none' }], o); }
  const jump = el => { if(el.animate && !reducedMotion()) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.4,.6,1)' }); };

  // ---------- fist bumps, comments, options ----------
  async function bump(p, b){ const was = p.mine; p.mine = !was; p.bumps += was ? -1 : 1; Phone.haptic(); refoot(p); const n = document.querySelector(`[data-hbpost="${CSS.escape(p.id)}"] .hbfoot [data-hb="bump"]`); if(n && !was) meet(n);
    try{ await HUB().do('bump', { id: p.id, on: !was }); }catch(e){ p.mine = was; p.bumps += was ? 1 : -1; refoot(p); gone(e, p); } }
  const gone = (e, p) => { wrong(e); if(e.code === 'hub_gone') drop(p.id); };
  function drop(id){ P.delete(id); if(FEED){ FEED = FEED.filter(p => p.id !== id); saveFeed(); } drawFeed(); document.querySelectorAll(`.hbgrid [data-hbpost="${CSS.escape(id)}"]`).forEach(e => e.remove()); if(ONE === id){ ONE = null; close('ovHbOne'); } }
  let ONE = null, TP = null, TALKS = [];
  function oneWin(id){ const p = P.get(id); if(!p) return; ONE = id; $('hbOneBody').innerHTML = post(p); open('ovHbOne'); fill($('hbOneBody')); }
  async function bumpsWin(p){ $('hbBumpS').textContent = t(p.bumps === 1 ? 'hbBump1' : 'hbBumpNn', { n: p.bumps }); $('hbBumpL').innerHTML = `<p class="pfempty">${esc(t('hbLoading'))}</p>`; open('ovHbBumps');
    try{ const r = await HUB().get('talk', { id: p.id }); wantFaces(r.bumps); $('hbBumpL').innerHTML = r.bumps.map(x => `<div class="hbline">${av(x, 'sm')}<b>${esc(nm(x))}</b><span class="hbfs">${ic(FIST, 20)}</span></div>`).join(''); }catch(e){ close('ovHbBumps'); gone(e, p); } }
  const say = () => { $('hbTkList').innerHTML = TALKS.length ? TALKS.map(c => `<div class="hbc">${av(c.by, 'sm')}<span><small><b>${esc(nm(c.by))}</b> ${esc(ago(c.at))}</small><span>${esc(c.text)}</span></span>${c.del ? `<button type="button" class="hbcx" data-hb="uncomment" data-id="${c.id}" aria-label="${esc(t('delete'))}">${svgIcon('trash', 18, 2)}</button>` : `<button type="button" class="hbcx" data-hb="reportc" data-id="${c.id}" aria-label="${esc(t('hbReport'))}">${svgIcon('flagw', 18, 2)}</button>`}</div>`).join('') : `<p class="pfempty">${esc(t('hbNoC'))}</p>`; };
  async function talkWin(p){ TP = p.id; TALKS = []; $('hbTkIn').value = ''; $('hbTkIn').placeholder = p.own ? t('hbCYour') : t('hbCFor', { n: p.by.name }); $('hbTkQ').innerHTML = p.own ? '' : ['hbK1', 'hbK2', 'hbK3', 'hbK4'].map(k => `<button type="button" class="btn" data-hb="quickc">${esc(t(k))}</button>`).join(''); $('hbTkList').innerHTML = `<p class="pfempty">${esc(t('hbLoading'))}</p>`; open('ovHbTalk');
    try{ const r = await HUB().get('talk', { id: p.id }); if(TP !== p.id) return; TALKS = r.comments; wantFaces(TALKS.map(c => c.by)); said(p); $('ovHbTalk').querySelector('.pop-bd').scrollTop = 1e6; }catch(e){ close('ovHbTalk'); gone(e, p); } }
  function said(p){ const c = TALKS[TALKS.length - 1]; p.comments = TALKS.length; p.last = c ? { name: c.by.id === myId() ? (hs() || {}).name || nm(c.by) : c.by.name, text: c.text } : null; say(); refoot(p); }
  async function comment(text){ text = String(text || '').trim().slice(0, 300); const p = P.get(TP); if(!text || !p) return; const b = $('hbTkGo'); b.disabled = true;
    try{ const r = await HUB().do('comment', { id: p.id, text }); $('hbTkIn').value = ''; Phone.haptic(); TALKS.push({ id: r.id, by: { id: myId(), name: (hs() || {}).name || '' }, at: r.at, text: r.text, del: true }); said(p); $('ovHbTalk').querySelector('.pop-bd').scrollTop = 1e6; }catch(e){ gone(e, p); } b.disabled = false; }
  let OPT = null;   // the options window: { post } or { person }
  function optWin(o){ OPT = o; const p = o.post, f = byId(o.person || p.by.id), row = (w, i, k, v, red) => `<button type="button" class="hbopt${red ? ' red' : ''}" data-hb="${w}">${i}<span>${esc(t(k, v))}</span></button>`, v = f && { n: f.name };
    $('hbOptBody').innerHTML = (p && p.own ? (p.body.kind === 'plan' ? '' : row('editwords', svgIcon('edit', 20, 2), 'hbWords')) + row('unpost', svgIcon('trash', 20, 2), 'hbDelPost', null, 1) : (p ? row('hide', svgIcon('eye', 20, 2), 'hbHide') : '') + (f ? row(f.muted ? 'unmute' : 'mute', svgIcon(f.muted ? 'play' : 'pause', 20, 2), f.muted ? 'hbUnmute' : 'hbMute', v) : '') + (p ? row('report', svgIcon('flagw', 20, 2), 'hbReport') : '') + (f && !p ? row('unfriend', svgIcon('minusCircle', 20, 2), 'hbRemove', v, 1) : '') + (f ? row('block', svgIcon('lock', 20, 2), 'hbBlock', v, 1) : '')); open('ovHbOpt'); }
  async function opt(w){ const o = OPT, p = o && o.post, f = o && byId(o.person || p.by.id), shut = () => { close('ovHbOpt'); if(!p && w !== 'mute' && w !== 'unmute') close('ovHbFriend'); };
    if(w === 'unpost'){ if(!(await ask(t('hbDelAsk'), t('delete')))) return; await HUB().do('unpost', { id: p.id }); shut(); keep({ [POSTED()]: Object.fromEntries(Object.entries(posted()).filter(([, v]) => v !== p.id)) }); drop(p.id); toast(t('hbDelDone'), undefined, undefined, 'saved'); }
    else if(w === 'hide'){ keep({ hidden: [...(N.hidden || []), p.id].slice(-200) }); shut(); if(ONE === p.id){ ONE = null; close('ovHbOne'); } drawFeed(); toast(t('hbHidden'), t('undo'), () => { keep({ hidden: N.hidden.filter(x => x !== p.id) }); drawFeed(); }); }
    else if(w === 'report'){ if(!(await ask(t('hbRepAsk'), t('hbReport')))) return; await HUB().do('report', { id: p.id }); shut(); toast(t('hbRepDone'), undefined, undefined, 'saved'); }
    else if(f){ if((w === 'block' || w === 'unfriend') && !(await ask(t(w === 'block' ? 'hbBlockAsk' : 'hbRemoveAsk', { n: f.name }), t(w === 'block' ? 'hbBlockB' : 'hbRemoveB')))) return; await link(f.id, w === 'unfriend' ? 'remove' : w); shut(); if(w === 'unmute') loadFeed(); toast(t(w === 'block' ? 'hbBlockDone' : w === 'unfriend' ? 'hbRemoveDone' : w === 'mute' ? 'hbMuteDone' : 'hbUnmuteDone', { n: f.name }), undefined, undefined, 'saved'); } }

  // a friend's plan into the saved workouts; it remembers whose it is, so Finished Workout can ask whether to keep it
  // first it is shown with a name to keep or change: "Vertz's Workout"
  let TAKE = null;
  async function save(p){ const d = wkUnpack(p.body.plan); if(!d) return toast(t('wsNotWk'), undefined, undefined, 'warning'); if(d.newer) return toast(t('wsNewer'), undefined, undefined, 'warning');
    const had = tpls.find(x => x.from && x.from.post === p.id); if(had){ if(await ask(t('wsHaveQ', { n: had.name }), t('wsStart'), t('wsNotNow'))){ if(active) openSession(); else startSession(had); } return; }
    TAKE = { d, from: { id: p.by.id, name: p.by.name, post: p.id } }; $('hbTkN').value = svFreeName(p.body.kind === 'plan' && d.name ? d.name : t('hbHis', { n: p.by.name }));
    $('hbTkL').innerHTML = p.body.ex.map(x => `<div class="hbrow"><span>${esc(exn(x))}</span><b>${x.s} × ${esc(x.r || '–')}</b></div>`).join(''); open('ovHbTake'); }
  async function takeGo(){ if(!TAKE) return; const { d, from } = TAKE; TAKE = null; d.name = $('hbTkN').value.trim().slice(0, 60) || svFreeName(t('hbHis', { n: from.name })); close('ovHbTake'); await wkImport(d, from); }
  // your own post as a QR code, for somebody standing next to you
  function qrOf(p){ const d = wkUnpack(p.body.plan); if(!d || d.newer) return; const n = p.body.kind === 'plan' ? p.body.name : t('hbHis', { n: myName() }), c = p.body.plan.split('~'); c[2] = wkEsc(n.slice(0, 60)); openWkQR({ name: n, exercises: d.exercises }, c.join('~')); }

  // ---------- posting a workout: by itself, the moment it is finished (owner, 2 Jan 2027: "there won't be a post button") ----------
  // N.due = finished workouts that are not up yet: kept until they are, so no connection or a closed app loses nothing
  let SES = null, FRESH = false, SHOT = null, PB = null, GONE = '';   // SHOT: { ses, img } the photo for this workout; PB: the post whose words are written; GONE: the workout whose post was just taken down
  const CAP = {};   // words written here { post id: text }, until the feed brings them
  const POSTED = () => solo() ? 'soloFor' : 'posted', posted = () => N[POSTED()] || {}, auto = () => N.auto !== false;
  const due = () => N.due || [], dueOf = ses => due().find(d => d.ses === ses), undue = id => keep({ due: due().filter(d => d.id !== id) }), shotKey = ses => 'hub:shot:' + ses;
  // a workout opened by mistake or only tried is none: under 3 sets, unless it was 10 minutes of cardio
  const mainSets = x => x.sets.filter(s => s.done && !s.skip && isMainSet(s));
  const real = ses => ses.exercises.reduce((a, x) => a + mainSets(x).length, 0) >= 3 || ses.exercises.filter(x => isCardio(x.exId)).reduce((a, x) => a + mainSets(x).reduce((b, s) => b + (+s.r || 0), 0), 0) >= 10;
  const shotOf = async ses => SHOT && SHOT.ses === ses ? SHOT.img : (await big().getCold(shotKey(ses)) || {}).img || null;
  const delShot = ses => { if(SHOT && SHOT.ses === ses) SHOT = null; if((N.shots || []).includes(ses)) keep({ shots: N.shots.filter(x => x !== ses) }); big().delCold(shotKey(ses)); };
  /** the workout is saved (js/wire/04-gym.js finishWorkout) */
  function finished(ses){ if(!joined() || !auto() || !real(ses)) return delShot(ses.id); if(posted()[ses.id] || dueOf(ses.id)) return;
    keep({ due: [...due(), { ses: ses.id, id: crypto.randomUUID(), who: myId(), at: Date.now() }].slice(-20) }); flush(); }
  let flushing = null;
  const flush = () => flushing || (flushing = sendDue().catch(() => {}).finally(() => { flushing = null; }));
  async function sendDue(){ let sent = false;
    for(const { id } of due()){ const d = due().find(x => x.id === id), ses = d && sessions.find(s => s.id === d.ses); if(!d) continue;
      if(!joined()) break; if(d.who !== myId() || !ses || Date.now() - d.at > 7 * 864e5){ undue(id); delShot(d.ses); continue; }
      const cap = d.cap || '', img = await shotOf(d.ses);
      try{ await HUB().do('post', { id, body: bodyOf(ses), caption: cap, ...(img ? { photo: img.slice(JPG.length) } : {}) }); }
      catch(e){ if(['bad_value', 'too_large'].includes(e.code)){ undue(id); delShot(d.ses); continue; } keep({ due: due().map(x => x.id === id ? { ...x, wait: 1 } : x) }); drawPosted(); break; }   // no connection, a full phone, too many today: tried again later
      const now = due().find(x => x.id === id); if(!now){ await HUB().do('unpost', { id }).catch(() => {}); delShot(d.ses); continue; }   // taken down while it was going up
      if(img) keepPhoto(id, img); keep({ due: due().filter(x => x.id !== id), [POSTED()]: Object.fromEntries([...Object.entries(posted()), [d.ses, id]].slice(-40)) }); delShot(d.ses); sent = true;
      if((now.cap || '') !== cap) await HUB().do('words', { id, text: now.cap || '' }).catch(() => {}); }
    drawPosted(); if(sent){ FEED = FEED || []; cardAt = 0; plan(1500); await loadFeed(); } }
  /** Finished Workout (js/gym.js showSummary) */
  function summary(ses, fresh){ SES = ses; FRESH = !!fresh; const top = $('smKeep'), tp = tpls.find(x => x.id === ses.tplId), f = fresh && tp && tp.from && !tp.from.kept && joined() ? tp.from : null; drawPosted();
    $('smMeal').classList.add('primary');
    top.innerHTML = f ? `<div class="hbkeep">${av(byId(f.id) || { id: f.id, name: f.name }, 'md')}<span><b>${esc(t('hbKeepQ', { n: tp.name }))}</b><small>${esc(t('hbKeepS', { n: f.name }))}</small></span><div><button type="button" class="btn" data-hb="planno">${esc(t('hbPlanNo'))}</button><button type="button" class="btn" data-hb="planyes">${esc(t('hbPlanYes'))}</button></div>${byId(f.id) ? `<button type="button" class="btn" data-hb="planbump">${ic(FIST, 20)}<span>${esc(t('hbBumpN', { n: f.name }))}</span></button>` : ''}</div>` : ''; }
  // what Finished Workout says about the post: it is up (or on its way), with a place for words and a way to take it down
  function drawPosted(){ const box = $('smPost'); if(!box || !SES) return; const d = dueOf(SES.id), was = posted()[SES.id], line = (k, i) => `<p class="hbpriv">${i ? svgIcon(i, 16, 2.4) : ''}${esc(t(k))}</p>`;
    box.innerHTML = !joined() ? '' : d || was ? line(was ? (solo() ? 'hbSoloIn' : 'hbPosted') : d.wait ? 'hbWait' : 'hbSending', was ? 'check' : '') + (FRESH ? `<div class="hbtwo"><button type="button" class="btn" data-hb="words">${esc(t('hbWords'))}</button><button type="button" class="btn" data-hb="takedown">${esc(t('hbTakeDown'))}</button></div>` : '')
      : FRESH && GONE === SES.id ? line('hbTaken') : FRESH && auto() && !real(SES) ? line('hbFew') : ''; }
  async function takeDown(){ const ses = SES; if(!ses || !(await ask(t('hbDelAsk'), t('hbTakeDown')))) return; const d = dueOf(ses.id), id = posted()[ses.id]; GONE = ses.id;
    if(id){ await HUB().do('unpost', { id }); keep({ [POSTED()]: Object.fromEntries(Object.entries(posted()).filter(([, v]) => v !== id)) }); drop(id); } else if(d){ undue(d.id); delShot(ses.id); } drawPosted(); }
  async function planKeep(w, b){ const tp = SES && tpls.find(x => x.id === SES.tplId); if(!tp || !tp.from) return; Phone.haptic();
    if(w === 'planbump'){ b.disabled = true; try{ await HUB().do('bump', { id: tp.from.post, on: true }); jump(b.querySelector('svg')); b.classList.add('on'); b.querySelector('span').textContent = t('hbBumped'); }catch(e){ b.disabled = false; wrong(e); } return; }
    if(w === 'planyes'){ tp.from.kept = 1; saveG('tpl'); toast(t('hbKept', { n: tp.name }), undefined, undefined, 'saved'); } else { SM_FRESH = false; delTpl(tp.id); } $('smKeep').innerHTML = ''; }
  // the words of a post: from Finished Workout, or from the options of your own post
  async function wordsWin(p){ if(!p){ if(!SES) return; const d = dueOf(SES.id), id = d ? d.id : posted()[SES.id]; if(!id) return; p = (!d && (P.get(id) || (FEED || []).find(x => x.id === id))) || { id, body: bodyOf(SES), caption: (d && d.cap) || CAP[id] || '', shot: d ? await shotOf(SES.id) : null }; }
    PB = p; $('hbCap').value = p.caption || ''; $('hbPrev').innerHTML = `<div class="hbpost hbprev"><header class="hbph"><span class="hbwho">${av({ id: myId(), name: '' })}<span><b>${esc(myName())}</b><small>${esc(ago(p.at || Date.now()))}</small></span></span></header>${slides(p, p.shot)}${dots(nSlides(p, p.shot))}</div>`; fill($('hbPrev')); $('hbOnlyS').textContent = t(solo() ? 'hbSoloP' : 'hbOnly'); open('ovHbPost'); }
  async function wordsGo(b){ if(!PB || b.disabled) return; const id = PB.id, text = $('hbCap').value.trim().slice(0, 200); b.disabled = true;
    try{ if(due().some(d => d.id === id)) keep({ due: due().map(d => d.id === id ? { ...d, cap: text } : d) });   // not up yet: they go with it
      else { const c = (await HUB().do('words', { id, text })).caption; [P.get(id), ...(FEED || []).filter(p => p.id === id)].forEach(p => { if(p) p.caption = c; }); saveFeed(); const p = P.get(id); if(p) refoot(p); }
      CAP[id] = text; close('ovHbPost'); close('ovHbOpt'); Phone.haptic(); toast(t('hbWordsOk'), undefined, undefined, 'saved'); }
    catch(e){ wrong(e); } b.disabled = false; }
  // drawn again as a smaller JPEG: it loses the place and the phone it was taken with, and fits the server
  async function shrink(file){ const url = URL.createObjectURL(file); try{ const i = new Image(); i.src = url; await i.decode(); for(const [side, q] of [[1080, .8], [1080, .65], [900, .6], [720, .55], [540, .5]]){ const k = Math.min(1, side / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', q); if(u.length - JPG.length <= 235000) return u; } return null; } finally { URL.revokeObjectURL(url); } }
  async function shoot(src, ses){ const f = await Phone.pickPhoto(src); if(!f) return false; let u = null; try{ u = await shrink(f); }catch(e){} if(!u){ toast(t('phBad'), undefined, undefined, 'photo-error'); return false; } SHOT = { ses, img: u }; keep({ shots: [...(N.shots || []).filter(x => x !== ses), ses] }); big().putCold(shotKey(ses), SHOT); return true; }
  /** Settings › Photo and Name: post my workouts, on or off */
  function drawAuto(){ const el = $('phPosts'); if(!el) return; el.innerHTML = !joined() ? '' : `<label>${esc(t('hbAuto'))}</label><div class="seg" role="group" aria-label="${esc(t('hbAuto'))}">${[[1, 'whOnS'], [0, 'whOffS']].map(([v, k]) => `<button type="button" data-hb="auto" data-v="${v}" class="${auto() === !!v ? 'on' : ''}" aria-pressed="${auto() === !!v}">${esc(t(k))}</button>`).join('')}</div><p class="hint">${esc(t('hbAutoS'))}</p>`; }
  // a saved workout for the friends (Profile › Share Workout)
  let PICK = null;
  function shareWin(){ PICK = null; $('hbShSub').textContent = t(solo() ? 'hbSoloP' : 'hbShS'); drawShare(); open('ovHbShare'); }
  function drawShare(){ $('hbShL').innerHTML = tpls.length ? tpls.map(x => `<button type="button" class="hbsh${PICK === x.id ? ' on' : ''}" data-hb="pickplan" data-id="${esc(x.id)}" aria-pressed="${PICK === x.id}"><span><b>${esc(x.name)}</b><small>${esc(nExT(x.exercises.length))}</small></span><i>${PICK === x.id ? svgIcon('check', 16, 3) : ''}</i></button>`).join('') : `<p class="pfempty">${esc(t('hbShNone'))}</p>`; const b = $('hbShGo'), x = tpls.find(z => z.id === PICK); b.disabled = !x; b.textContent = x ? t('hbShOne', { n: x.name }) : t('pfShare'); }
  async function shareGo(b){ const x = tpls.find(z => z.id === PICK); if(!x) return; b.disabled = true; try{ await HUB().do('post', { id: crypto.randomUUID(), body: planBody(x), caption: '' }); close('ovHbShare'); toast(t('hbPostDone'), undefined, undefined, 'saved'); FEED = FEED || []; ui.hubTab = 'feed'; saveUI(); drawn = ''; draw(); $('pgProfile').scrollTop = 0; }catch(e){ wrong(e); } b.disabled = false; }

  // the Gym Coach asks once per workout for a photo, in the rest on the last exercise. The one time something shows itself during a workout (Petros asked for it).
  // Three times Not Now in a row: it stays away for the next workouts, then asks again (the question is the only way to a photo)
  const REST_ASK = 4;
  function ticked(x){ plan(1500); if(!joined() || !active || !auto() || N.asked === active.id || !REST || (SHOT && SHOT.ses === active.id)) return;
    const l = active.exercises, i = l.indexOf(x); if(l.length < 2 || i !== l.length - 1 || (!active.tplId && l.length < 3) || !l.slice(0, i).every(z => z.ended || z.skipped || z.sets.some(s => s.done))) return;
    if((N.no || 0) >= 3) keep({ no: 0, skip: REST_ASK }); if(N.skip > 0) return keep({ skip: N.skip - 1, asked: active.id });
    keep({ asked: active.id }); bubble(t('hbShotQ'), true); }
  function bubble(text, q){ let el = $('hbShot'); if(!el){ el = document.createElement('div'); el.id = 'hbShot'; el.className = 'hbshot'; el.setAttribute('role', 'status'); $('sesDock').prepend(el); }
    el.innerHTML = `<small>${esc(t('gymCoachT'))}</small><b>${esc(text)}</b>${q ? `<div><button type="button" class="btn" data-hb="shotno">${esc(t('hbNotNow'))}</button><button type="button" class="btn primary" data-hb="shotyes">${svgIcon('camera', 18, 2)}<span>${esc(t('hbShoot'))}</span></button></div>` : ''}`; void el.offsetWidth; el.classList.add('in'); if(!q) setTimeout(bubbleOff, 3500); }
  const bubbleOff = () => { const el = $('hbShot'); if(el) el.classList.remove('in'); };
  async function shotYes(){ const id = active && active.id; bubbleOff(); if(!id) return; keep({ no: 0 }); if(await shoot('camera', id)) bubble(t('hbShotOk')); }

  // ---------- the leaderboards (js/profile.js lbRows) ----------
  const board = ex => friends().filter(p => p.card && p.card.lifts && p.card.lifts[ex]).map(p => ({ id: p.id, name: p.name, photo: p.face && F[p.id] && F[p.id].img ? JPG + F[p.id].img : '', initial: (p.name || '').charAt(0).toUpperCase(), kg: p.card.lifts[ex].kg, date: p.card.lifts[ex].date }));
  /** two or more on the board: the first three stand on steps */
  function podium(rows){ if(!on() || rows.length < 2) return ''; const a = rows.slice(0, 3), st = r => r ? `<div class="hbst p${rows.indexOf(r) + 1}"><span class="lbav">${r.photo ? `<img class="avimg" src="${r.photo}" alt="">` : r.initial ? esc(r.initial) : svgIcon('user', 18, 2)}</span><b>${esc(r.me ? myName() : r.name)}</b><div><em>${r.place}</em><small>${lbW(r.kg)}</small></div></div>` : '<div class="hbst"></div>'; return `<div class="hbpod" aria-hidden="true">${st(a[1])}${st(a[0])}${st(a[2])}</div>`; }
  const boardSay = () => solo() ? t('hbSoloF') : !on() || friends().length ? '' : t(joined() ? 'hbBoardAdd' : 'hbBoardIn');

  // ---------- taps ----------
  document.addEventListener('click', async e => { const tb = e.target.closest('[data-hbtab]'); if(tb) return pick(tb.dataset.hbtab); const b = e.target.closest('[data-hb]'); if(!b) return; const w = b.dataset.hb, id = b.dataset.id, a = b.closest('[data-hbpost]'), p = a && P.get(a.dataset.hbpost);
    try{
      if(w === 'join'){ Phone.haptic(); start(); } else if(w === 'agree') agree(b); else if(w === 'namego') nameGo(b); else if(w === 'rename') nameWin('name'); else if(w === 'leave') leave();
      else if(w === 'quiet'){ keep({ quiet: !N.quiet }); Acc.draw(); toast(t(N.quiet ? 'hbQuietOn' : 'hbQuietOff'), undefined, undefined, 'saved'); plan(100); }
      else if(w === 'add'){ Phone.haptic(); if(solo()) toast(t('hbSoloF')); else addWin(); } else if(w === 'share'){ Phone.haptic(); shareWin(); } else if(w === 'copy'){ const c = codeOf(); await Phone.copy(`${c.name}#${c.code}`); toast(t('hbCopied'), undefined, undefined, 'saved'); } else if(w === 'find') findGo(b); else if(w === 'scan') startWkScan('friend');
      else if(w === 'asks') nextAsk(); else if(w === 'yes') answer(true, b); else if(w === 'no') answer(false, b); else if(w === 'unask') await link(id, 'remove'); else if(w === 'unblock') await link(id, 'unblock');
      else if(w === 'who'){ Phone.haptic(); friendWin(id); } else if(w === 'live'){ Phone.haptic(); liveWin(id); } else if(w === 'cmp') cmpWin(); else if(w === 'frtab'){ FT = b.dataset.v; $('hbFrSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('hbTheirs').classList.toggle('hide', FT !== 'posts'); $('hbStats').classList.toggle('hide', FT !== 'stats'); } else if(w === 'fropt') optWin({ person: WHO });
      else if(w === 'quick') send(b.textContent); else if(w === 'send') send($('hbLvIn').value); else if(w === 'back') bumpBack(b);
      else if(w === 'older'){ b.disabled = true; await loadFeed(true); } else if(w === 'again'){ $('hbFeed').innerHTML = `<p class="pfempty hbwait">${esc(t('hbLoading'))}</p>`; loadFeed(); }
      else if(w === 'open'){ Phone.haptic(); oneWin(b.dataset.hbpost); } else if(p && w === 'bump') bump(p, b); else if(p && w === 'talk') talkWin(p); else if(p && w === 'bumps') bumpsWin(p); else if(p && w === 'more') optWin({ post: p }); else if(p && w === 'save') await save(p); else if(p && w === 'qr'){ Phone.haptic(); qrOf(p); } else if(w === 'takego') await takeGo();
      else if(w === 'quickc') comment(b.textContent); else if(w === 'comment') comment($('hbTkIn').value);
      else if(w === 'uncomment'){ await HUB().do('uncomment', { id: +id }); TALKS = TALKS.filter(c => c.id !== +id); const q = P.get(TP); if(q) said(q); }
      else if(w === 'reportc'){ if(await ask(t('hbRepAskC'), t('hbReport'))){ await HUB().do('report', { id: TP, comment: +id }); toast(t('hbRepDone'), undefined, undefined, 'saved'); } }
      else if(['unpost', 'hide', 'report', 'mute', 'unmute', 'block', 'unfriend'].includes(w)) await opt(w);
      else if(w === 'words'){ Phone.haptic(); await wordsWin(); } else if(w === 'editwords') await wordsWin(OPT && OPT.post); else if(w === 'wordsgo') await wordsGo(b); else if(w === 'takedown') await takeDown();
      else if(w === 'auto'){ keep({ auto: b.dataset.v === '1' }); Phone.haptic(); drawAuto(); }
      else if(['planyes', 'planno', 'planbump'].includes(w)) planKeep(w, b); else if(w === 'pickplan'){ PICK = id; Phone.haptic(); drawShare(); } else if(w === 'sharego') shareGo(b);
      else if(w === 'shotno'){ keep({ no: (N.no || 0) + 1 }); bubbleOff(); } else if(w === 'shotyes') shotYes();
    }catch(err){ wrong(err); } });

  function boot(){ $('hbTrophy').innerHTML = svgIcon('trophy', 24, 2); $('hbNameIn').addEventListener('input', nameSay); $('hbFrOpt').innerHTML = ic(DOTS);
    [['hbTkIn', () => comment($('hbTkIn').value)], ['hbLvIn', () => send($('hbLvIn').value)], ['hbNameIn', () => nameGo($('hbNameGo'))], ['hbInCode', () => findGo($('hbFind'))]].forEach(([i, f]) => $(i).addEventListener('keydown', e => { if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); f(); } }));
    big().getCold('hub:faces').then(f => { if(f && typeof f === 'object') F = { ...f, ...F }; if(joined()) draw(); }); big().delCold('hub:shot');   // the one place of a photo before 2 Jan 2027
    (N.shots || []).filter(x => !(active && active.id === x) && !dueOf(x)).forEach(delShot); if(due().length) setTimeout(flush, 3000); if(joined()) plan(2500); }
  return { boot, on, myName, online: () => on() && !solo(), joined, sync, page, start, settingsPart, drawAuto, scanCode, found, finished, summary, ticked, board, podium, boardSay, shareWin, bubbleOff, soon: () => { if(joined()){ cardAt = 0; plan(1500); } } };
})();
