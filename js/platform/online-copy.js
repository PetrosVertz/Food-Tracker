// The online copy (server/README.md): food, workouts and body data of a signed-in person who said yes to it are kept on the server too, so a lost
// phone loses nothing and a second phone shows the same. The phone stays the first place: the app works without it, and nothing waits for it.
// Food Track · Gym Buddy — plain browser script (no build step). Nothing on screen here: js/account.js shows it and says when the lists may change.
//
// What this phone knows (Store name 'copy', this phone only): { user: whose copy, since: the yes it belongs to (the server deletes the copy with the yes),
//   next: how far this phone has read, first: not joined yet, anew: the copy is another one than before, compare everything (renew), at: last time all was well, err: what is in the way, full: the UTC day whose room is used up,
//   before: when the safety copy from before joining was made }
// Store.big 'copy:have': { name: { record key: 'fingerprint time' } } = what the server has and when that was changed, as this phone knows it. A record whose
//   fingerprint differs goes up; so nothing depends on a clock or on a mark that got lost. 'copy:profile' = the profile as the server has it, to join two changed ones field by field.
// Rules when the same record changed on two phones: the newer change wins (the server decides the same way); a delete is a change.
// Joining a phone that has data to a copy that has data: the side with the longer history leads, the other one fills in what is missing (the rules of
//   Settings › Import, js/platform/backup.js), and what was on the phone is put aside first (Store.big cold 'copy:before'). Something with an id of its
//   own that was deleted in the copy later than it was changed here is deleted here too.
// The copy was made afresh, or went back in time (the button server-undo): every record is compared again and the newer change wins, deletes too.

const OnlineCopy = (() => {
  const ROWS = 150, BYTES = 150000, MOST = 400000;   // one push; a single record bigger than MOST stays here (the server takes 512 KB)
  const SOON = 15000, LATEST = 60000, AGAIN = 5 * 60000;   // a change goes up after 15 quiet seconds, at the latest after a minute; coming back after 5 minutes reads again
  const DAY_USED = ['daily_limit', 'copy_busy', 'day_used'], today = () => Math.floor(Date.now() / 864e5);
  const st = () => Store.load('copy', null), put = p => { const s = st(); return !s || Store.save('copy', { ...s, ...p }) !== false; };   // false: no room to write it down
  const pause = () => new Promise(r => setTimeout(r, 0));
  // js/account.js fills these: may the lists on screen change right now? · they changed · something about the copy changed
  const ui_ = { quiet: () => true, changed(){}, paint(){}, gone(){}, done(){} };

  // a short fingerprint of a record (FNV-1a and its length). '' = there is none
  const fp = j => { let x = 2166136261; for(let i = 0; i < j.length; i++){ x ^= j.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36) + '.' + j.length.toString(36); };
  let H = null, turn = 0, busy = false, again = '', timer = null, since0 = 0, touched = {}, prog = null, readAt = 0, told = -1, spins = 0, stuck = null;   // told: how far the copy is, as the server just said (heard). stuck: a problem this phone has no room to write down
  const load = async () => { await Store.big.ready(); if(!H) H = Store.big.get('copy:have') || {}; };
  const keep = () => Store.big.put('copy:have', H);
  const set = (n, k, f, at) => { const h = H[n] = H[n] || {}; if(f) h[k] = f + ' ' + (at || 0).toString(36); else delete h[k]; };
  const known = (n, k) => { const x = String((H[n] || {})[k] || ''), i = x.indexOf(' '); return i < 0 ? [x, 0] : [x.slice(0, i), parseInt(x.slice(i + 1), 36) || 0]; };
  // when a record was changed here. A change is always later than what it was made from; if the mark says otherwise it got lost (the app was killed within
  // half a second, or the storage was full): then it is now, and that is written down. Sent with the old time, the server would keep its own and say nothing
  const mark = (n, k) => { const at = Store.copy.when(n, k), was = known(n, k)[1]; if(at > was) return at; const now = Math.max(Date.now(), was + 1); Store.copy.stamp(n, k, now); return now; };

  const linked = () => { const s = st(); return !!s && Server.signedIn() && s.user === Server.account().id; };
  const open = () => { const m = Server.account().me; return !Server.under16() && (!m || !m.copy || m.copy.open); };
  /** this phone's food and workouts belong to the copy of somebody else */
  const foreign = () => { const s = st(); return !!s && !!s.user && s.user !== Server.account().id; };

  // ---------- reading: what other phones changed ----------
  // what to do with the records that came: { take: for Store, have: what the server has now }. Nothing is changed yet
  function weigh(got){
    const take = {}, have = [], byName = {};
    got.forEach(c => { (byName[c.name] = byName[c.name] || new Map()).set(c.key, c); });
    for(const [n, list] of Object.entries(byName)){ if(!Store.copy.names().includes(n)) continue; const here = new Map(Store.copy.rows(n).map(r => [r[0], r]));
      list.forEach((c, k) => { const mine = here.get(k), lf = mine ? fp(JSON.stringify(mine[1])) : '', rf = c.deleted ? '' : fp(JSON.stringify(c.value)), [kf, kat] = known(n, k);
        have.push([n, k, rf, c.at]); if(lf === rf) return;
        const ours = mine ? lf !== kf : Store.copy.gone(n, k), at = ours && (Store.copy.when(n, k) || kat) ? mark(n, k) : 0;   // nothing at all is known about when: what came wins
          // changed or deleted here since this phone last talked to the server. A record that is just missing here is not a change: it comes back
        const add = (v, when) => (take[n] = take[n] || []).push([k, v, when]);
        if(ours && n === 'profile' && mine && !c.deleted){ const both = fields(mine[1], c.value, Store.big.get('copy:profile'), at > c.at); if(fp(JSON.stringify(both)) !== lf) add(both, Math.max(at, c.at + 1)); return; }
        if(ours && (at > c.at || (kf === rf && kat === c.at))) return;   // the second: what came is what this change was made from
        add(c.deleted ? undefined : c.value, c.at); }); }
    return { take, have };
  }
  // the profile, changed on both sides: field by field, against the one both started from
  function fields(mine, theirs, base, newer){ const out = {}, J = JSON.stringify, b = base || {};
    new Set([...Object.keys(theirs), ...Object.keys(mine)]).forEach(k => { const m = J(mine[k]), x = J(theirs[k]), o = J(b[k]), v = m === x ? mine[k] : base && m === o ? theirs[k] : base && x === o ? mine[k] : !base && m === undefined ? theirs[k] : !base && x === undefined ? mine[k] : newer ? mine[k] : theirs[k]; if(v !== undefined) out[k] = v; });
    return out; }
  function apply(w){ if(Object.keys(w.take).length){ if(!Store.copy.take(w.take)) throw Object.assign(new Error(''), { code: 'phone_full' }); ui_.changed(Object.keys(w.take), false); }
    w.have.forEach(x => set(...x)); }
  const baseline = got => { got.forEach(c => { if(c.name === 'profile') Store.big.put('copy:profile', c.deleted ? null : c.value); }); };

  // ---------- the first time: two lists become one ----------
  const NAMES = { exCustom: 'custom', tpls: 'tpl', gymPlan: 'plan', sessions: 'sessions', comeback: 'comeback', active: 'active', exGear: 'gear' };   // Store names inside a backup file's "gym"
  const LISTS = { foods: [], meals: [], supps: [], suppLog: {}, fridge: [], groc: [], dayLog: {}, days: {}, plans: {}, targets: null, weights: {}, sleepLog: {}, combos: [], logPhr: {}, foodFix: {}, profile: {}, sessions: [], tpls: [], exCustom: [], gymPlan: {}, exGear: {}, streak: null, comeback: null };
  const flat = f => ({ ...f, ...Object.fromEntries(Object.entries(NAMES).map(([n, g]) => [n, (f.gym || {})[g]])) });
  const file = f => ({ app: 'tracker', schema: Store.SCHEMA, ...f, gym: Object.fromEntries(Object.entries(NAMES).map(([n, g]) => [g, f[n]])) });
  const pick = f => Object.fromEntries(Object.entries(LISTS).map(([n, none]) => [n, f[n] == null ? JSON.parse(JSON.stringify(none)) : f[n]]));
  const much = f => f.sessions.length + Object.keys(f.dayLog).length + Object.keys(f.weights).length;
  function join(got, kept){
    H = {}; const there = {}; got.forEach(c => { if(!c.deleted) (there[c.name] = there[c.name] || []).push([c.key, c.value, c.at]); });
    const last = new Map(got.map(c => [c.name + ' ' + c.key, c.at])), dead = {}; got.forEach(c => { if(c.deleted && Store.copy.names().includes(c.name) && Store.copy.ids(c.name) && c.at > Store.copy.when(c.name, c.key)) (dead[c.name] = dead[c.name] || []).push([c.key, undefined, c.at]); });
    if(!Object.keys(there).length && !got.length) return false;   // an empty copy: everything here goes up
    if(Object.keys(dead).length){ if(!Store.copy.take(dead)) throw Object.assign(new Error(''), { code: 'phone_full' }); ui_.changed(Object.keys(dead), true); }
    const phone = JSON.parse(JSON.stringify(Store.snapshot())), mine = pick(flat(phone)), theirs = pick(Store.copy.build(there)), mineLeads = !kept || much(mine) > much(theirs);
    const own = { active: phone.gym.active, athleteMem: phone.athleteMem, muscleFlags: phone.muscleFlags };   // what never travels stays as it is
    const p = mineLeads ? Backup.plan({ ...mine, ...own }, file(theirs)) : Backup.plan({ ...theirs, ...own }, file(mine)); if(!p.ok) throw Object.assign(new Error(''), { code: 'server' });
    p.next.comeback = mineLeads ? mine.comeback || theirs.comeback : theirs.comeback || mine.comeback;
    const take = {}, now = Date.now();
    Store.copy.names().forEach(n => { const here = new Map(Store.copy.rows(n).map(([k, v]) => [k, JSON.stringify(v)])), acc = new Map((there[n] || []).map(([k, v, at]) => [k, [JSON.stringify(v), at]]));
      acc.forEach(([j, at], k) => set(n, k, fp(j), at));
      Store.copy.split(n, p.next[n]).forEach(([k, v]) => { const j = JSON.stringify(v), a = acc.get(k), same = !!a && a[0] === j, at = last.get(n + ' ' + k) || 0;
        // what leads here must win there too: its change time has to be later than the one the server knows, or the server keeps its own
        if(j !== here.get(k) || (!same && at >= Store.copy.when(n, k))) (take[n] = take[n] || []).push([k, v, same ? a[1] : Math.max(now, at + 1)]); }); });
    if(Object.keys(take).length){ if(!Store.copy.take(take)) throw Object.assign(new Error(''), { code: 'phone_full' }); ui_.changed(Object.keys(take), true); }
    return true;
  }

  // ---------- one round ----------
  const same = my => { if(my !== turn || !linked()) throw Object.assign(new Error(''), { code: 'changed' }); };   // signed out, switched off or another person meanwhile
  let wait = false;
  const calm = async my => { try{ while(!ui_.quiet()){ if(!wait){ wait = true; ui_.paint(); } await new Promise(r => setTimeout(r, 1500)); same(my); } }finally{ wait = false; } };   // nothing on screen may change under the person's fingers
  async function read(my){
    let next = st().next || 0, got = [], r;
    do { r = await Server.copy.pull(next); same(my); if(r.made && r.made !== st().since){ if(!afresh(r.made)) throw Object.assign(new Error(''), { code: 'phone_full' }); again = 'start'; same(my); } got.push(...r.changes); next = r.next; } while(r.more);
    if(st().first){
      const some = got.some(c => !c.deleted); let kept = false;
      if(some) do { await calm(my); kept = await Store.big.putCold('copy:before', { at: Date.now(), data: Store.snapshot() }); same(my); } while(!ui_.quiet());   // put aside first, then joined in the same breath
      if(join(got, kept) && kept) put({ before: Date.now() });
    } else { let w = weigh(got); if(Object.keys(w.take).length){ await calm(my); w = weigh(got); } apply(w); }
    baseline(got); readAt = Date.now(); put({ next, first: undefined }); await keep();
  }
  // only: { name: Set of keys } = just these; without it every record is looked at, in slices, so the screen never waits. hurt: something is missing here that nobody deleted
  async function changed(my, only, healed){ same(my);   // and after every pause: the copy may have been switched off meanwhile
    const out = []; let hurt = false, big = 0;
    for(const n of only ? Object.keys(only) : Store.copy.names()){ const h = H[n] || {}, here = new Set(); let i = 0;
      for(const [k, v] of Store.copy.rows(n)){ here.add(k); if(only && !only[n].has(k)) continue; const j = JSON.stringify(v), f = fp(j);
        if(f !== known(n, k)[0]){ if(j.length > MOST) big++; else out.push({ n, k, f, j, at: mark(n, k) }); } if(!only && ++i % 200 === 0){ await pause(); same(my); } }
      for(const k in h) if(!here.has(k)){ if(Store.copy.gone(n, k)) out.push({ n, k, f: '', j: '', at: mark(n, k) }); else if(healed) set(n, k, ''); else hurt = true; }   // still missing after that: the server does not have it either
      if(!only){ await pause(); same(my); } }
    if(big) console.warn('online copy: too big for it', big);
    return { out, hurt };
  }
  async function write(list, my){
    let others = false; prog = list.length > ROWS ? { n: 0, of: list.length } : null;
    for(let i = 0; i < list.length;){ const part = []; let size = 0;
      while(i < list.length && part.length < ROWS && (!part.length || size + list[i].j.length < BYTES)){ size += list[i].j.length; part.push(list[i++]); }
      if(prog){ prog.n = i - part.length; ui_.paint(); }
      const r = await Server.copy.push(part.map(x => ({ name: x.n, key: x.k, at: x.at, ...(x.f ? { value: JSON.parse(x.j) } : { deleted: true }) }))); same(my);
      part.forEach(x => { set(x.n, x.k, x.f, x.at); if(x.n === 'profile') Store.big.put('copy:profile', x.f ? JSON.parse(x.j) : null); });
      if(r.seq - part.length === st().next) put({ next: r.seq }); else others = true;   // somebody else wrote in between: read once more
      if(prog) await keep(); }
    prog = null; if(list.length) await keep(); return others;
  }
  // what the server had counts no more. Before it is forgotten: whatever was changed here since then keeps its time, also when the mark got lost
  async function renew(my){
    for(const n of Store.copy.names()){ if(!H[n]) continue; for(const [k, v] of Store.copy.rows(n)){ const f = known(n, k)[0]; if(f && f !== fp(JSON.stringify(v))) mark(n, k); } for(const k in H[n]) if(Store.copy.gone(n, k)) mark(n, k); await pause(); same(my); }
    H = {}; Store.big.del('copy:profile'); await keep(); same(my); put({ anew: undefined }); }
  // why: 'start' = look at everything · 'read' = come back after a while · 'push' = something changed here
  async function run(why){
    if(busy){ again = again === 'start' || why === 'start' ? 'start' : why === 'read' ? 'read' : again || why; return; }
    const s = st(); if(!linked() || !open() || s.full === today()) return;
    clearTimeout(timer); timer = null; since0 = 0; busy = true; again = ''; const my = turn; let err = null;
    try{ await load(); same(my); if(why === 'start') ui_.paint(); if(st().anew){ why = 'start'; await renew(my); }
      const news = told < 0 || told !== (st().next || 0) || st().first || why === 'read'; told = -1;   // the server just said that nothing is new: one question less at every start
      if(st().first || (why !== 'push' && news)) await read(my); else if(!news) readAt = Date.now();
      let only = why === 'push' ? touched : null, healed = false;
      for(let i = 0; i < 4; i++){ touched = {}; const c = await changed(my, only, healed); same(my);
        if(c.hurt){ healed = true; only = null; put({ next: 0 }); await read(my); continue; }   // a damaged list: the copy puts back what is missing, then everything is looked at once more
        if(await write(c.out, my)) await read(my);
        only = touched; if(!Object.keys(only).length) break; }   // something was logged while this ran
    }catch(e){ err = my !== turn || !linked() ? 'changed' : e.code || 'server'; if(err !== 'changed' && !e.code) console.warn('online copy', e); }
    busy = false; prog = null;
    if(err === 'changed'){ if(again && ++spins > 3) soon(again, 65000); else if(again) run(again); return; }   // whatever the reason: it never asks the server again and again without a pause
    spins = 0;
    if(err === 'sync_consent'){ drop(); ui_.gone(); return; }
    stuck = put(err ? { err, ...(DAY_USED.includes(err) ? { full: today() } : {}) } : { err: undefined, full: undefined, at: Date.now() }) ? null : 'phone_full';
    ui_.paint(); if(!err && !s.at) ui_.done(); if(err === 'slow_down') soon('start', 65000); else if(!err && (again || Object.keys(touched).length)) soon(again || 'push');
  }
  function soon(why, wait){ if(!linked()) return; if(!since0) since0 = Date.now(); clearTimeout(timer); timer = setTimeout(() => run(why || 'push'), wait || Math.max(0, Math.min(SOON, since0 + LATEST - Date.now()))); }

  Store.onChange((n, ch) => { if(!ch || !linked() || !Store.copy.names().includes(n)) return; const t = touched[n] = touched[n] || new Set(); ['added', 'changed', 'removed'].forEach(k => ch[k].forEach(([key]) => t.add(String(key)))); if(!busy) soon(stuck || st().err ? 'start' : 'push'); });
  document.addEventListener('visibilitychange', () => { if(!linked()) return; if(document.visibilityState === 'hidden'){ if(timer) run(stuck || st().err ? 'start' : 'push'); } else if(stuck || st().err) run('start'); else if(Date.now() - readAt > AGAIN && readAt) run('read'); });
  addEventListener('online', () => { if(linked() && st().err === 'offline') run('start'); });

  // ---------- on, off ----------
  /** the person said yes (js/account.js): the server writes it down first */
  async function link(){ const r = await Server.copy.agree(true); turn++; H = {}; touched = {}; await Store.big.ready(); await keep(); await Store.big.del('copy:profile');
    if(!Store.save('copy', { user: Server.account().id, since: r.since, next: 0, first: true })) throw Object.assign(new Error(t('saveFail')), { code: 'phone_full' }); run('start'); }
  /** the yes is taken back: the server deletes the copy, this phone keeps everything. Without a connection it throws, and nothing changes */
  async function unlink(){ await Server.copy.agree(false); drop(); }
  function drop(){ turn++; H = stuck = null; touched = {}; prog = null; clearTimeout(timer); timer = null; Store.save('copy', null); Store.big.del('copy:have'); Store.big.del('copy:profile'); }
  // the copy was made afresh, or the server went back in time: compare everything, the newer change wins
  function afresh(made){ if(!put({ since: made, next: 0, err: undefined, full: undefined, anew: true })) return false; turn++; return true; }   // false: the phone is full. One write, so it is done to the end even when the app is closed now (renew)
  /** what the server said about the copy (/v1/me), at every start */
  function heard(c){ if(!c || !linked()) return; const s = st();
    if(!c.since){ drop(); ui_.gone(); return; }   // taken back on another phone, or a new text to agree to
    if(c.since !== s.since || (!busy && !readAt && c.seq < (s.next || 0))) afresh(c.since);
    told = c.seq; run('start'); }
  const state = () => { const s = st(); return !linked() ? null : { at: s.at || 0, err: stuck || s.err || null, busy, wait, first: !!s.first, prog, open: open(), before: s.before || 0 }; };
  /** what was on this phone before it was joined, as a backup file (Settings › Import takes it) */
  const before = async () => { const b = await Store.big.getCold('copy:before'); return b && b.data ? new Blob([JSON.stringify(b.data, null, 2)], { type: 'application/json' }) : null; };
  /** all was copied within the last 3 days (no backup reminder then) */
  const fresh = () => { const s = st(); return linked() && !stuck && !s.err && Date.now() - (s.at || 0) < 3 * 864e5; };
  return { linked, foreign, fresh, link, unlink, drop, heard, run, state, before, hooks: h => Object.assign(ui_, h) };
})();
