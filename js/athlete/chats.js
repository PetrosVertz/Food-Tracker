// Athlete OS 2.0 · chats: the daily fresh chat (with the 2-hour grace) and the full chat archive the coaches can search.
// Food Track · Gym Buddy — plain browser script, after memory.js. Saved through Store.big (the large store, D19), never raw IndexedDB.
//
// Owner rule (2026-12-01, OWNER_NOTES): each coach chat box is fresh every day. After midnight it is NOT reset while the user is still at it:
// a message within the last 2 hours keeps the chat, and each new message extends that by 2 hours. Once the user has been away more than 2 hours
// after midnight, the next open starts a fresh chat. Example: chat at 23:50 and 00:40, then sleep → the chat stays until 02:40; opening at 08:00
// is a new day. The coaches can still read earlier chats (recap() in the fact sheet, chatSearch tool).
//
// Records (Store.big): 'chat:<coach>:<day>' = { id, day, at, msgs: [{ who: 'me' | 'bot', text, at, mid?, by? }] }   (one per coach chat per day)
//                      'chatmeta:<coach>'    = { day, last }   the day the open chat started, the last USER message time
// In backups as `chats` (Store.snapshot); importAll() merges a backup's archive (additive: messages you lack are added by time + text).

const AthleteChats = (() => {
  const GRACE = 2 * 36e5, CUT = 1200, MAX_MSGS = 400;
  const big = () => (typeof Store !== 'undefined' && Store.big) ? Store.big : null;
  const dayOf = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const nm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');
  try{ if(big()) big().ready(); }catch(e){}

  // the rule itself (pure): should a chat that started on meta.day, last written to at meta.last, be fresh at `now`?
  function stale(meta, now){
    if(!meta || !meta.day) return false;
    now = now || Date.now();
    if(dayOf(now) === meta.day) return false;          // same calendar day: keep
    return !(meta.last && now - meta.last <= GRACE);   // a new day: keep only within 2 hours of the last message
  }
  const metaOf = id => (big() && big().get('chatmeta:' + id)) || null;
  // a user message arrived in this chat: it starts today's chat if there is none, and extends the grace
  function touch(id, now){ now = now || Date.now(); const b = big(); if(!b) return null;
    const m = metaOf(id), next = m && m.day && !stale(m, now) ? { day: m.day, last: now } : { day: dayOf(now), last: now };
    b.put('chatmeta:' + id, next).catch(() => {}); return next; }
  // is it time for a fresh chat? (true also clears the meta, so the next message starts the new day's chat)
  function shouldReset(id, now){ const m = metaOf(id); if(!stale(m, now)) return false; const b = big(); if(b) b.del('chatmeta:' + id).catch(() => {}); return true; }

  // keep the chat as it is now in the archive (called after each answer; replaces that day's record for this coach)
  const slim = x => ({ who: x.who === 'me' ? 'me' : 'bot', text: String(x.text || (x.cards ? x.cards.map(c => c.title || '').filter(Boolean).join(' · ') : '')).slice(0, CUT), at: x.at || null,
    ...(x.mid ? { mid: String(x.mid).slice(0, 24) } : {}), ...(/^[a-z]{2,12}$/.test(x.by || '') ? { by: x.by } : {}), ...(/^[a-z0-9]{2,12}$/.test(x.kw || '') ? { kw: x.kw } : {}) });   // kw: a keyword question bubble (Coach chat spec)
  function archive(id, msgs, now){
    const b = big(); if(!b || !Array.isArray(msgs)) return;
    const m = metaOf(id), day = (m && m.day) || dayOf(now || Date.now());
    const list = msgs.filter(x => x && !x.work && !x.first && (x.text || x.cards)).map(slim).filter(x => x.text).slice(-MAX_MSGS);
    if(!list.length) return;
    b.put(`chat:${id}:${day}`, { id, day, at: Date.now(), msgs: list }).catch(() => {});
  }
  const records = () => { const b = big(); return b ? b.list('chat:').map(k => b.get(k)).filter(r => r && Array.isArray(r.msgs)) : []; };
  const label = id => id === 'gym' ? 'Gym Coach' : id === 'chef' ? 'Food Coach' : id;

  // search(q, { from, to, coach, n }): the lines that share words with q (newest first), each with its date and coach
  function search(q, o){
    o = o || {}; const w = nm(q).split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 2), out = [];
    records().filter(r => (!o.coach || r.id === o.coach) && (!o.from || r.day >= o.from) && (!o.to || r.day <= o.to)).sort((a, b) => b.day.localeCompare(a.day)).forEach(r => {
      r.msgs.forEach(x => { const s = nm(x.text); const hits = w.filter(y => s.includes(y)).length; if(!w.length || hits) out.push({ day: r.day, coach: r.id, who: x.who, text: x.text, mid: x.mid || null, hits }); }); });
    return out.sort((a, b) => b.hits - a.hits || b.day.localeCompare(a.day)).slice(0, o.n || 12);
  }
  // a short recap of the earlier chats (not today's open one), both coaches, for the shared fact sheet: the user's own lines first
  // what the coach answered last on the two newest days (its first sentence), so the next chat goes on from it instead of starting over
  const said = (r, rs) => { if(rs.indexOf(r) > 1) return ''; const b = r.msgs.filter(x => x.who !== 'me' && x.text).pop(); if(!b) return ''; const x = b.text.replace(/[*_#`]|\[\[chart\]\]/g, '').replace(/\s+/g, ' ').trim(), m = x.match(/^.{20,}?[.!?;](?=\s|$)/);
    return x ? ` (the coach's last answer began: "${(m ? m[0] : x).slice(0, 160).replace(/"/g, "'")}")` : ''; };
  // owner, 1 Jan 2027: no cut in letters; the last 30 days, each question once (asked again = its newest day, with how often). Older days: chatSearch;
  // what matters for good is a note. max: a limit in letters, when a caller needs one
  const RECAP_D = 30, qkey = s => nm(s).replace(/[^\p{L}\p{N} ]+/gu, '').replace(/\s+/g, ' ').trim();
  function recap(now, max){
    now = now || Date.now(); const today = dayOf(now), from = dayOf(now - RECAP_D * 864e5), cur = { chef: metaOf('chef'), gym: metaOf('gym') };
    const rs = records().filter(r => !(cur[r.id] && cur[r.id].day === r.day) && r.day !== today && r.day >= from).sort((a, b) => b.day.localeCompare(a.day)); if(!rs.length) return '';
    const n = {}, seen = new Set(); rs.forEach(r => new Set(r.msgs.filter(x => x.who === 'me').map(x => qkey(x.text))).forEach(k => { n[k] = (n[k] || 0) + 1; }));
    const lines = rs.map(r => { const mine = r.msgs.filter(x => x.who === 'me').filter(x => { const k = qkey(x.text); if(k.length < 3 || seen.has(k)) return false; seen.add(k); return true; });
      return mine.length ? `${r.day} ${label(r.id)}: ` + mine.map(x => '"' + x.text.replace(/\s+/g, ' ').slice(0, 160) + '"' + (n[qkey(x.text)] > 1 ? ` (on ${n[qkey(x.text)]} days)` : '')).join('; ') + said(r, rs) : ''; }).filter(Boolean);
    let s = lines.join('\n'); if(max && s.length > max) s = s.slice(0, max).replace(/[^\n]*$/, '').trim();
    return s;
  }
  // a backup's archive: messages you lack are added (by time + text); a day you have nothing for is added whole
  async function importAll(list){
    const b = big(); if(!b || !Array.isArray(list)) return 0; await b.ready(); let n = 0;
    for(const r of list){ if(!r || typeof r !== 'object' || !/^[a-z]{2,12}$/.test(r.id || '') || !/^\d{4}-\d{2}-\d{2}$/.test(r.day || '') || !Array.isArray(r.msgs)) continue;
      const k = `chat:${r.id}:${r.day}`, have = b.get(k), msgs = (have && Array.isArray(have.msgs)) ? have.msgs.slice() : [], seen = new Set(msgs.map(x => (x.at || '') + '|' + x.text));
      r.msgs.forEach(x => { if(!x || typeof x.text !== 'string') return; const y = slim(x), sig = (y.at || '') + '|' + y.text; if(seen.has(sig)) return; seen.add(sig); msgs.push(y); n++; });
      msgs.sort((a, c) => (a.at || 0) - (c.at || 0));
      await b.put(k, { id: r.id, day: r.day, at: (have && have.at) || r.at || Date.now(), msgs: msgs.slice(-MAX_MSGS) }); }
    return n;
  }
  // today's open chat of one coach, the user's own lines (Fill My Macros reads the Food Coach's chat: same brain)
  function today(id, n){ const m = metaOf(id), b = big(); if(!m || !b) return ''; const r = b.get(`chat:${id}:${m.day}`); if(!r) return '';
    return r.msgs.filter(x => x.who === 'me').slice(-(n || 6)).map(x => '"' + x.text.replace(/\s+/g, ' ').slice(0, 120) + '"').join('; '); }
  // Coach chat spec (1 Dec 2026): the dated chats in the chat window. current(id): the day of the open chat (today, or yesterday inside the 2-hour grace);
  // days(id): every day that has a saved chat for that section; get(id, day): that day's saved chat (read-only view), or null
  function current(id, now){ now = now || Date.now(); const m = metaOf(id); return m && m.day && !stale(m, now) ? m.day : dayOf(now); }
  const days = id => records().filter(r => r.id === id && r.msgs.length).map(r => r.day).sort();
  function get(id, day){ const b = big(); const r = b && b.get(`chat:${id}:${day}`); return r && Array.isArray(r.msgs) ? r : null; }
  const stats = () => ({ days: records().length, bytes: big() ? big().bytes() : 0, where: big() ? big().where() : 'none' });
  return { GRACE, today, current, days, get, stale, touch, shouldReset, archive, search, recap, importAll, stats, dayOf, records };
})();
