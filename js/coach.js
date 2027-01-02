// ---------- 0.7.4.3 Coach chat: ONE chat window that Food Coach (chef robot) and Gym Coach (sweatband robot) share ----------
// Looks like the Claude app's chat: a big round box pinned at the bottom that grows with the text, a round accent send button,
// your messages as bubbles on the right, the robot's answers as plain text on the left with its small face, results as cards.
// Refinements (changes 13 + 18): one component for Food Coach and Gym Coach. Pill → robot bubble; tapping the bubble glides it to the top
// right and the chat opens as a big panel hanging from that corner (transform + opacity only); Back (the arrow, the phone's back), a tap on
// the dimmed page or on the bubble shrinks it back and the bubble goes home: into the pill it was opened from, or, once you have moved it, to where you left it. Drag the bubble onto its pill's spot to turn it back into the pill.
//
// Other parts use it like this:
//   Coach.setup(id, { kind, title, first, placeholder, camera, send })   once, to say how that coach answers (all optional)
//     kind  'chef' | 'gym' (the robot; ids starting with 'gym' default to the gym robot)
//     title / first / placeholder   text or a function returning text (the window title, the opening message, the box hint)
//     camera   true → a big camera circle left of the chat box; photos wait above the box (up to 4, with a comment) and come to send()
//              as img: one base64 JPEG, or a list of them when there are several
//     send(text, chat, img)   answers one message; without it the coach just talks (a short AI conversation)
//     starters   a list of short questions (or a function returning one) shown as chips under the opening message until you write; a tap sends it
//     share      another id: this window is a second door into that id's conversation (same messages, memory and answers); first / starters / camera stay its own
//     persist    { load(id, chat) → saved messages | null, save(id, messages | null) }: the chat survives a restart (the coach owns where it is kept;
//                restored cards come back as plain text, without buttons). Without it the chat lives until the app closes, as before.
//   Coach.open(id, first)     opens that chat, or reopens it where you left it; first = the opening message (optional)
//                             (a third argument, a rect, is where the bubble starts from: the pill's face; coach.js only)
//   Coach.photo(id, img, text)   opens that chat and sends a photo (base64 JPEG) with it (the scanner)
//   Coach.minimize(id)        puts that chat on screen as its robot bubble without opening it
//   Coach.dismiss(id)         ends that chat and forgets it (its bubble goes, the coach pill comes back)
//   Coach.has(id)             true while that chat's bubble is on screen
//   Coach.post(id, text, cards)   the coach says something without an AI call (a local hint); shown when that chat is open, kept otherwise
// The chat object given to send():
//   chat.say(text)            the robot answers with plain text
//   chat.cards(list)          the robot answers with result cards; returns the cards so you can change them later
//   chat.update(card, patch)  change a card (e.g. { done: 'Added', dim: false }) and redraw it
//   chat.status(text)         changes the robot's "working" line while it thinks: Thinking… / Searching your foods… / Searching the web… / Reading the photo… (t('coachSt…'))
//   chat.ask(prompt, img, o)  the AI call for this chat (gemini, quiet: the chat shows its own thinking dots, AI.dots; Back cancels nothing)
//   chat.transcript()         the last few messages as plain lines, to put in a prompt (kept short to save AI use)
//   chat.history()            the same as a list: [{ who: 'me' | 'bot', text }]
// Coach chat spec (owner, 1 Dec 2026): one character, "Coach" (chef's hat in food, sweatband in gym); the entry point is "My Coach"; replies carry
// his face with the title Coach and a faint AI Assistant (first of back-to-back replies only), are formatted (paragraphs, "- " bullets, numbered lines, **bold**) and appear
// word by word; up to 4 keywords (js/data/coach-kw.js) are coloured and a tap asks Coach in the chat (answers cached per keyword + language in
// Store.big 'kw:<lang>:<id>', this device only); quick-reply chips above the box; long-press a message to copy; a failed answer gets Retry.
// The title is the chat's date: tap it for the calendar of chats (dots on days with a chat); an old day opens read-only with "Back to Today".
// A card: { title, sub, tag, tagKind, cls (extra class for its look), body (html), dim (greyed until added), actions: [{ label, primary, off(), run(card, chat) }], done (text once handled), undo() }
//   off()  Food Coach 2.0: true → that button is shown disabled (e.g. Add while a row has no food)
const Coach = (() => {
  const CH = {}, CFG = {}, KEEP = 20, CUT = 400, VIS = 15;   // Coaches 2.0: today's chat goes to the AI in fuller form (was 12 × 280)
    // the AI sees the last KEEP messages in full, each cut to CUT letters; the window shows the last VIS ("Show Earlier Messages" shows the rest; everything kept stays in the chat)
  let cur = null, anc = null;   // anc: what the open window hangs from (its bubble, or the header robot that opened it)
  const val = v => typeof v === 'function' ? v() : v;
  const rmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kindOf = id => (CFG[id] && CFG[id].kind) || (/^gym/.test(id) ? 'gym' : 'chef');
  const cfg = id => CFG[id] || {};
  const title = id => val(cfg(id).title) || t('coachMy');   // Coach chat spec: one Coach, "My Coach" everywhere he is opened from
  const firstMsg = id => val(cfg(id).first) || Persona.line(kindOf(id) === 'gym' ? 'coachGymHi' : 'coachFoodHi');
  // cfg.share: windows that are only different doors to ONE conversation (Gym Coach: Create a Workout, Start a Workout, the live workout): they get the same chat
  // object (messages, memory, answers); each keeps its own opening message, chips and bubble
  const chat = id => CH[id] || (CH[id] = cfg(id).share && cfg(id).share !== id ? chat(cfg(id).share) : { id, msgs: [], ctl: null, draft: '', img: null });
  const has = id => !!$('cb-' + id);

  // ---- the chat object handed to send() ----
  // by: the coach that answers when a question was handed over (Supervisor.handoff): its id for its own logic, prompt, context and answer
  // check; the messages still go into this chat (c), marked with that coach
  function api(c, by, as){   // as: the window it was asked in (a shared chat's door, e.g. gymlive): its own specialist, no label
    // everything Coach says during an answer waits its turn (reveal): text writes out, then a card pops in, then the next part
    const push = m => { if(by) m.by = by; m.hold = true; c.msgs.push(m); if(!c.busy) reveal(c); return m; }, sid = by || (as && typeof Supervisor !== 'undefined' && Supervisor.spec(as) ? as : c.id);
    return {
      id: sid,
      say: (text, o) => { push({ who: 'bot', text: airy(String(text || '')), at: Date.now(), mk: uid(), ...(o && o.kwa ? { kwa: o.kwa } : {}), ...(c.work && c.work.live ? { inst: true } : {}) }); },   // Coaches 4.0: already read as it streamed → shown at once
      cards: list => { const cs = (list || []).map(x => ({ ...x, cid: uid() })); push({ who: 'bot', cards: cs }); return cs; },
      status: text => { const w = c.work; if(!w || w.live) return; w.status = String(text || ''); const el = cur === c.id && document.querySelector('#coachList .cwork .cst'); if(el) el.textContent = AI.untail(w.status); },
      update(card, patch){ Object.assign(card, patch || {}); draw(); keepMsgs(c.id); },
      // Coaches 3.0 A1: an answer that could not be made → "I didn't catch that, can you repeat?" + Repeat (sends the same question again)
      miss: err => { const h = c.q && !c.q.img ? memHit(c.id, c.q.text) : null;   // A8: a past answer to the same question before "I didn't catch that"
        if(h){ push(memMsg(c.id, h, { ...c.q })); return; }
        push({ who: 'bot', text: missText(err), err: true, at: Date.now(), mk: uid(), rt: c.q ? { ...c.q } : null, ...(err && err.nokey ? { nokey: true } : {}) }); },
      // Athlete OS: through the Supervisor (this coach's context, answer check, per-coach numbers); still one gemini() request per message
      ask: (prompt, img, o) => { c.ctl = c.ctl || new AbortController();
        return typeof Supervisor !== 'undefined' ? Supervisor.ask(sid, prompt, img, { quiet: true, hist: histFull(c), onLook: need => { const w = c.work, l = typeof AthleteTree !== 'undefined' && AthleteTree.label ? AthleteTree.label(need) : ''; if(w && !w.live && l){ w.status = l; const el = cur === c.id && document.querySelector('#coachList .cwork .cst'); if(el) el.textContent = AI.untail(l); } }, onRedo: need => { const w = c.work; if(!w) return; w.live = ''; w.status = (typeof AthleteTree !== 'undefined' && AthleteTree.label ? AthleteTree.label(need) : '') || w.status; draw(); }, onText: x => liveText(c, x), ...(o || {}), signal: c.ctl.signal }) : gemini(prompt, img, null, c.ctl.signal, { quiet: true, ...(o || {}) }); },
      // Athlete Tree step 9: a message the phone cannot place → a small AI step picks the branches first (the same Stop button ends it)
      guess: async (text, coach) => { if(typeof AthleteTree === 'undefined' || !AthleteTree.guess) return; c.ctl = c.ctl || new AbortController(); await AthleteTree.guess(text, { coach, signal: c.ctl.signal }); },
      // Coaches 4.0: true when this chat goes to the AI as real turns (the prompt then needs no copy of the conversation)
      turns: () => turnsOn(sid),
      history: () => hist(c),
      earlier: () => older(c),   // the user's own older lines (before the last KEEP messages) as one short line, for a prompt
      transcript: () => turnsOn(sid) ? TURNS_NOTE : older(c) + hist(c).map(h => `${hhmm(h.at)}${h.who === 'me' ? 'User' : 'Coach'}: ${h.text}`).join('\n'),
    };
  }
  // ---- Coaches 4.0: a real conversation ----
  const turnsOn = id => { try{ return typeof Supervisor !== 'undefined' && !!Supervisor.turns && Supervisor.turns(id); }catch(e){ return false; } };
  const TURNS_NOTE = '(The conversation so far is in the messages above, in full; their newest message ends this one.)';
  // the coach's words while they are being written (AIProvider streams them): the "thinking" line becomes the text itself, updated once a frame
  const nextFrame = f => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 16));
  function liveText(c, sofar){ const w = c.work; if(!w) return;
    const v = (typeof AIProvider !== 'undefined' && AIProvider.aiTalkShown ? AIProvider.aiTalkShown(sofar) : '').replace(/\[\[chart\]\]/g, '').trim();
    w.live = v; if(w.raf) return;
    w.raf = 1; nextFrame(() => { w.raf = 0; if(!(cur && chat(cur) === c)) return; const el = document.querySelector('#coachList .cwork'); if(!el) return;
      if(w.live){ el.classList.add('clive'); el.setAttribute('data-streaming', ''); el.innerHTML = fmtReply(w.live, false); } pinKeep(); }); }
  // Coaches 3.0 A1 (owner, 2026-12-08): a failed answer says "I didn't catch that, can you repeat?" with Repeat. Only a failure that Repeat
  // cannot fix keeps its own words: no key / wrong key, no model, today's limit, the key's quota, a provider that can't do it, a request the
  // provider turned down, and being offline.
  // Coaches 3.0 A8: the answer memory (AthleteMemory.answers) — the closest past answer for this question, said as "From Memory" with
  // Ask The Coach (Repeat's button, which then drops that past answer and asks for a fresh one). o.online: a clear question, nearly the same words.
  const memKind = id => kindOf(id) === 'gym' ? 'gym' : 'food';
  function memHit(id, q, o){ try{ return q && typeof AthleteMemory !== 'undefined' && AthleteMemory.answers ? AthleteMemory.answers.find(memKind(id), q, lang, o) : null; }catch(e){ return null; } }
  function memMsg(id, hit, rt){ try{ AthleteMemory.answers.used(memKind(id), hit.id); }catch(e){}
    return { who: 'bot', text: airy(hit.reply), mem: hit.id, memC: memKind(id), at: Date.now(), mk: uid(), rt }; }
  function missText(err){ const k = err && err.kind;
    if(err && (err.nokey || err.nomodel || k === 'cap' || k === 'auth' || k === 'rate' || k === 'unsupported' || (k === 'other' && err.status >= 400 && err.status < 500))) return AI.friendly(err);
    if(typeof navigator !== 'undefined' && navigator.onLine === false) return t('coachOffline');
    return t('coachMiss'); }
  // item 4: each line of the chat a coach reads starts with its time "[14:05] ", so it knows when it said something
  const hhmm = at => at ? `[${new Date(at).toTimeString().slice(0, 5)}] ` : '';
  // Athlete OS continuity: messages older than the last KEEP are not sent in full; the user's last few older ones go as one short line
  function older(c){ const ms = c.msgs.filter(m => !m.work), old = ms.slice(0, Math.max(0, ms.length - KEEP)).filter(m => m.who === 'me' && m.text).slice(-6);
    return old.length ? `(Earlier in this chat the user said: ${old.map(m => '"' + m.text.replace(/\s+/g, ' ').slice(0, 70) + '"').join('; ')})\n` : ''; }
  // the coach's own persistence (cfg.persist), never for a chat that is still answering
  function keepMsgs(id){ const c = CH[id]; if(!c) return; const ms = c.msgs.filter(m => !m.work && !m.note && !m.err && !m.opts);
    if(typeof AthleteChats !== 'undefined') try{ AthleteChats.archive(c.id, ms); }catch(e){ console.warn('chat archive', e); }   // Coaches 2.0: the full chat, kept in the large store
    const p = cfg(id).persist; if(!p) return; try{ p.save(id, ms); }catch(e){ console.warn('coach persist', e); } }
  // Coaches 2.0: a fresh chat each day (2-hour grace after midnight, AthleteChats). The old chat is already in the archive; the coaches can still read it.
  function dayReset(id){ const c = chat(id); if(typeof AthleteChats === 'undefined' || c.busy || !AthleteChats.shouldReset(c.id)) return false;
    c.msgs = []; c.showAll = false; Object.keys(CFG).forEach(k => { if(chat(k) === c){ const p = cfg(k).persist; if(p) try{ p.save(k, null); }catch(e){} } }); return true; }
  function hist(c){
    // keyword questions and their general answers are not the conversation. Coaches 3.0 A4: this comment used to sit in the middle of the
    // line and hid the .map() below, so cards were never in the chat the coach read and long messages were never shortened
    return c.msgs.filter(m => !m.work && !m.note && !m.err && !m.kw && !m.kwa).slice(-KEEP).map(m => ({ who: m.who, at: m.at, text: (m.text || cardWords(m.cards) || (m.opts ? '[answer buttons] ' + m.opts.join(' / ') : '') || (m.img ? '[photo]' : '')).slice(0, m.text ? CUT : CUT * 2) }));
  }
  // owner, 10 Dec 2026: the focus note (Supervisor.focus) quotes the last two messages IN FULL, so it gets the chat without the per-message cut
  function histFull(c){ return c.msgs.filter(m => !m.work && !m.note && !m.err && !m.kw && !m.kwa).slice(-KEEP).map(m => ({ who: m.who, at: m.at, text: m.text || cardWords(m.cards) || (m.opts ? '[answer buttons] ' + m.opts.join(' / ') : '') || (m.img ? '[photo]' : '') })); }
  // Coaches 3.0 A4: a card in the chat, in words — its title, line, what the feature says is on it (ctx: e.g. a numbered food list) and
  // what happened to it (Applied / Discarded / Undone …), so "that one", "the second one", "no, the other" resolve against it
  const plain = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  function cardWords(cards){ const l = (cards || []).map(x => { const w = [x.title, x.sub, x.ctx].map(plain).filter(Boolean).join(' · '); if(!w) return '';
      return `[card] ${w}${x.done ? ` (${plain(x.done)})` : ''}`; }).filter(Boolean);
    return l.join('; '); }

  // Coaches 4.0: a chart card in words for the conversation: which chart with which settings, and what it showed (the numbers on it)
  function chartCtx(x, g){ const set = ['kind', 'days', 'exercise', 'exercise2', 'muscle', 'attachment', 'list', 'window'].filter(k => x && x[k] != null && x[k] !== '').map(k => `${k}: ${x[k]}`).join(', ');
    return `chart (${set})${g && g.html ? ' showing: ' + plain(g.html).slice(0, 400) : ''}`; }
  // ---- graph cards (Athlete Tree step 6) ----
  const cardOf = el => { const n = el.closest('[data-cid]'), c = cur && CH[cur]; return n && c ? c.msgs.flatMap(m => m.cards || []).find(x => x.cid === n.dataset.cid) : null; };
  // its page; a day's food opens on the touched day
  function cardGo(to, cd){ const d = cd && cd.pt && cd.pt[4], mu = to === 'gym-prog' && cd ? CoachCharts.muscleOf(cd.spec) : ''; minimize();
    // a card about lifts of one muscle: the Progress page on that muscle, with its window already open (owner, 2 Jan 2027)
    if(mu){ SBM.cur = mu; SBM.part = null; const here = location.hash === '#gym-prog'; location.hash = '#gym-prog'; if(here) renderProgress(); setTimeout(() => { if(location.hash === '#gym-prog' && $('sbmCard') && SBM.cur === mu) openSbm(mu); }, 360); return; }
    if(to === 'body'){ openSettings(); setTimeout(() => { fillSettings(); open('ovSBody'); }, 360); return; }
    if(to === 'today' && typeof curDay !== 'undefined'){ curDay = /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : todayKey(); if(location.hash === '#today') renderToday(); } location.hash = '#' + to; if(to === 'today') renderToday(); }
  // another period: the same graph drawn again from the app's records (no AI). Ask About This: the graph, and the touched point, as your message
  function cardTap(b){ const cd = cardOf(b), c = cur && CH[cur]; if(!cd || !cd.spec || !c) return;
    if(b.dataset.cxper != null){ const spec = { ...cd.spec, days: +b.dataset.cxper, say: undefined }, g = CoachCharts.render(spec), n = b.closest('[data-cid]'); if(!g) return; Object.assign(cd, { spec, body: g.html, title: g.title, ctx: chartCtx(spec, g), pt: null });
      n.outerHTML = cardHtml(cd); graphFlow($('coachList').querySelector(`[data-cid="${cd.cid}"]`)); keepMsgs(cur); return; }
    if(c.view || c.busy){ if(c.busy) toast(t('aiStill'), undefined, undefined, 'coach'); return; }
    const ta = $('coachIn'), keep = ta.value; ta.value = cd.pt ? t('coachAskPt', { t: cd.title, v: cd.pt[5] || cd.pt[2], d: cd.pt[3] }) : t('coachAskG', { t: cd.title }); send(); if(keep){ ta.value = keep; c.draft = keep; ta.dispatchEvent(new Event('input')); } }
  // without a send() of its own: a short, friendly AI conversation in the coach's role
  async function talk(text, ch, img){
    const gym = kindOf(ch.id) === 'gym';
    const role = gym ? 'Here you are Gym Coach, in the workout tracker.' : 'Here you are Food Coach, in the food tracker, for someone who lifts weights.';
    const r = await ch.ask(`${AI.voice(gym ? 'gym' : 'chef')}${role} Answer the user's last message in ${lang === 'el' ? 'Greek' : 'English'}, briefly (at most ${AI.words(120)} words), following the formatting rules.${AI.dietRules()}${AI.knows(gym ? 'gym' : 'food', ch.id)}
Conversation so far:
${ch.transcript()}
${img ? 'The user also sent the attached photo.' : ''}
Return ONLY JSON: {"reply": string}`, img);
    if(r && r.reply) ch.say(r.reply); else ch.miss();
  }

  // ---- drawing ----
  const face = (k, s, think) => `<span class="cav" aria-hidden="true">${AI.robot(k, s || 18, think)}</span>`;
  // his face, the name as a title and a faint "AI Assistant" under it (owner, 31 Dec 2026), above the first of back-to-back replies (Coach chat spec). think: he is working on it
  const lbl = (k, think) => `<div class="clbl">${face(k, 32, think)}<span class="cname"><b>${esc(t('coachLbl'))}</b><small>${esc(t('coachLblSub'))}</small></span></div>`;
  function cardHtml(x){
    const tag = x.tag ? ` <span class="ctag ${esc(x.tagKind || '')}">${esc(x.tag)}</span>` : '';
    const acts = x.done ? `<div class="ccdone">${svgIcon('check', 16, 2.6)}<span>${esc(x.done)}</span>${x.undo ? `<button type="button" class="ccundo" data-cundo>${t('undo')}</button>` : ''}</div>`
      : (x.actions || []).length ? `<div class="ccacts">${x.actions.map((a, i) => `<button type="button" class="ccbtn${a.primary ? ' pri' : ''}${a.pill ? ' pill' : ''}" data-ca="${i}"${a.off && a.off() ? ' disabled' : ''}>${esc(a.label)}</button>`).join('')}</div>` : '';
    return `<div class="ccard${x.cls ? ' ' + esc(x.cls) : ''}${x.dim && !x.done ? ' dim' : ''}${x.done ? ' done' : ''}" data-cid="${x.cid}">
      ${x.title || x.sub ? `<div class="cchead"><b>${esc(x.title || '')}${tag}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}${x.spec && x.spec.kind !== 'steps' ? `<button type="button" class="ccask" data-cxask>${esc(t('coachAskThis'))}</button>` : ''}</div>` : ''}${x.whyOpen ? String(x.body || '').replace('<details class="actwhy">', '<details class="actwhy" open>') : x.body || ''}${acts}</div>`;   // C4: the "Why?" fold stays open across redraws
  }
  // a reply as html: paragraphs, "- " bullets, "1. " numbered lines, **bold**; kw → up to 4 coloured keywords (taps = buttons unless ro, read-only)
  const KS = '', KM = '', KE = '', XS = '';
  // one thing with its facts (owner, 2 Jan 2027): "Incline bench press: 19 sets, best 70 kg x 7, +17%" is never one comma line; the name is a small title and every
  // fact its own bullet. → { h, ps } or null (a sentence, a tip, a list of words: it stays an ordinary bullet)
  const mk0 = x => x.replace(new RegExp(`[${KS}${XS}][a-z0-9]*${KM}|${KE}|\\*\\*`, 'g'), ''), even = x => (x.match(/\*\*/g) || []).length % 2 === 0 && x.split(KM).length === x.split(KE).length;
  const TITLE = /^\*\*([^*]{2,70}?):?\*\*:?$/;   // a line that is only a bold name
  function facts(x){ const m = x.match(/^(.{2,90}?)(?::\*\*|\*\*:|:)\s+(.+)$/); if(!m) return null; const h = m[1].replace(/^\*\*/, ''), ps = m[2].replace(/[.,;]\s*$/, '').split(/[,;]\s+(?![^(]*\))|\s+·\s+/).map(p => p.replace(/^(and|και)\s+/i, '').trim()).filter(Boolean);
    if(mk0(h).length > 60 || !even(h) || !ps.length || ps.some(p => mk0(p).length > 40 || !even(p)) || ps.filter(p => /\d/.test(mk0(p))).length * 2 < ps.length) return null;
    return { h, ps: ps.map(p => p.replace(new RegExp(`^((?:\\*\\*)?(?:[${KS}${XS}][a-z0-9]*${KM})?)(\\p{Ll})(?=\\p{L})`, 'u'), (q, a, c) => a + c.toUpperCase())) }; }
  // Style 1 + Style 3 (owner, 2 Jan 2027): talk is plain short sentences, things compared are a small table. T = [[corner, fact, fact], [name, value, value] …], one row
  // per thing; two things stand side by side (turned around), three or more go down the side. Only the change (+17%) is coloured
  const CHG = /^[+\u2212-]\s?\d+(?:[.,]\d+)*\s?(?:%|kg|lb|g|kcal|reps?|κιλά)?$/;
  function table(T, inl){ const n = Math.max(...T.map(r => r.length)); let R = T.map(r => Array.from({ length: n }, (_, i) => r[i] && even(r[i]) ? r[i].trim() : mk0(r[i] || '').trim()));
    const two = R.length === 3 && n > 2; if(two) R = R[0].map((_, i) => R.map(r => r[i]));
    const cell = (x, i) => i ? `<td${CHG.test(mk0(x)) ? ` class="${/^[\u2212-]/.test(mk0(x)) ? 'dn' : 'up'}"` : ''}>${inl(x) || '–'}</td>` : `<th scope="row">${inl(x)}</th>`;
    return `<div class="ctblw"><table class="ctbl${two ? ' two' : ''}"><thead><tr>${R[0].map((x, i) => i ? `<th scope="col">${inl(x)}</th>` : '<td></td>').join('')}</tr></thead><tbody>${R.slice(1).map(r => `<tr>${r.map(cell).join('')}</tr>`).join('')}</tbody></table></div>`; }
  // Style 2 (owner, 2 Jan 2027): things that each have their own details, one row each: "- Name | result | details"
  function rows(R, tag, inl){ const fix = x => { x = (x || '').trim(); return even(x) ? x : mk0(x); };
    return `<${tag} class="crows">${R.map((r, i) => { const c = r.map(fix), m = mk0(c[1] || ''), sub = c.slice(2).filter(Boolean).join(' · '); return `<li><div><span class="crn">${tag === 'ol' ? i + 1 + '. ' : ''}${inl(c[0])}</span>${c[1] ? `<span class="crv${CHG.test(m) && !/^[\u2212-]/.test(m) ? ' up' : ''}">${inl(c[1])}</span>` : ''}</div>${sub ? `<small>${inl(sub)}</small>` : ''}</li>`; }).join('')}</${tag}>`; }
  // a fact in two parts: "19 sets" → Sets 19, "best 70 kg × 7" → Best 70 kg × 7, "+17%" → Progress +17%, "40 g protein" → Protein 40 g; null = no clear name for it
  function label(p){ const cap = w => w.charAt(0).toUpperCase() + w.slice(1); let m; if(CHG.test(p) && /%$/.test(p)) return [t('coachTblCh'), p];
    if((m = p.match(/^(\d[\d.,\u2013-]*)\s*(sets?|reps?|kcal|σετ|επαναλήψεις)$/i))) return [/^(set|rep)$/i.test(m[2]) ? cap(m[2]) + 's' : /^kcal$/i.test(m[2]) ? 'kcal' : cap(m[2]), m[1]];
    if((m = p.match(/^(\d[\d.,]*\s?(?:g|kg|ml|γρ))\s+(\p{L}+)$/iu))) return [cap(m[2]), m[1]];
    return (m = p.match(/^(\p{L}[\p{L} ]{1,18}?):?\s+([+\u2212-]?\d.*)$/u)) ? [cap(m[1]), m[2]] : null; }
  function asTable(fs){ if(fs.length < 2) return null; const L = [], rows = fs.map(f => { const o = {}; for(const p of f.ps){ const q = label(mk0(p)); if(!q || o[q[0]] != null) return null; o[q[0]] = q[1]; if(!L.includes(q[0])) L.push(q[0]); } return o; });
    if(rows.includes(null) || L.length > 4 || L.length < 2 || L.some(l => rows.filter(r => r[l] != null).length * 2 < rows.length)) return null;
    const c = t('coachTblCh'); if(L.includes(c)) L.unshift(...L.splice(L.indexOf(c), 1)); return [['', ...L], ...rows.map((r, i) => [fs[i].h, ...L.map(l => r[l] || '')])]; }
  function fmtReply(text, kw, ro, skip){   // skip: a keyword id not to colour (the one this answer explains)
    let s = String(text || '').replace(/[-]/g, '').replace(/\r/g, '').replace(/(\d|kg|lb|κιλά) [xχ] (?=\d)/g, '$1 × ').replace(/(^|[\s(|])-(?=\d+(?:[.,]\d+)?\s?%)/g, '$1−');
    // exercise names open their window (GymIntel.spots, owner 1 Jan 2027); they win over a keyword in the same words
    let xs = []; if(kw && !ro && typeof GymIntel !== 'undefined' && GymIntel.spots) try{ xs = GymIntel.spots(s).slice(0, 10); }catch(e){}
    const kws = kw && typeof CoachKw !== 'undefined' ? CoachKw.find(s, 5).filter(h => h.id !== skip && !xs.some(x => h.start < x.end && x.start < h.end)).slice(0, 4) : [];
    [...xs.map((h, i) => ({ ...h, open: XS + i })), ...kws.map(h => ({ ...h, open: KS + h.id }))].sort((a, b) => b.start - a.start).forEach(h => { s = s.slice(0, h.start) + h.open + KM + s.slice(h.start, h.end) + KE + s.slice(h.end); });
    const inl = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '').replace(new RegExp(KS + '([a-z0-9]+)' + KM + '([^' + KE + ']*)' + KE, 'g'), (m, id, w) => {
      const k = typeof CoachKw !== 'undefined' && CoachKw.byId(id); if(!k) return w;
      return ro ? `<span class="ckw kw-${k.cat}">${w}</span>` : `<button type="button" class="ckw kw-${k.cat}" data-kw="${id}" aria-label="${esc(t('coachKwA', { x: w }))}">${w}</button>`; })
      .replace(new RegExp(XS + '(\\d+)' + KM + '([^' + KE + ']*)' + KE, 'g'), (m, i, w) => xs[i] ? `<button type="button" class="cxl" data-cxinfo="${esc(xs[i].id)}" aria-label="${esc(t('coachExOpen', { x: w }))}">${w}</button>` : w);
    const out = []; let para = [], list = null;
    // the opening sentence (the takeaway) in bold, only when it is short and more follows: a whole bold block is hard to read (owner, 1 Jan 2027)
    const bare = x => x.replace(/[][a-z0-9]*||\*\*/g, ''), total = bare(s).trim().length;
    const lead = x => { const m = x.match(lang === 'el' ? /^.*?[.!?;](?=\s|$)/ : /^.*?[.!?](?=\s|$)/), a = m ? m[0] : x, n = bare(a).length; return n <= 120 && (a.match(/\*\*/g) || []).length % 2 === 0 && total > n + 20 && !/:$/.test(a) ? `<span class="clead${a.length === x.length && /\.$/.test(bare(a)) && para.length === 1 ? ' big' : ''}">${inl(a)}</span>${inl(x.slice(a.length))}` : inl(x); };
    const ttl = h => `<p class="cgt">${inl(h)}</p>`; let bold = null;   // bold: the last paragraph is only a bold name; a list right after it makes it that list's title
    const endPara = () => { if(!para.length) return; const b = para[para.length - 1].match(TITLE); bold = null; if(b && !/[.!?;]$/.test(mk0(b[1]))){ para.pop(); flat(); bold = b[1]; out.push(`<p><b>${inl(bold)}</b></p>`); } else flat(); para = []; };
    const flat = () => { if(para.length) out.push(`<p>${para.map((x, i) => !out.length && !i ? lead(x) : inl(x)).join('<br>')}</p>`); };
    const endList = end => { if(!list) return; const L = list, fs = L.items.map(facts); list = null;
      if(L.items.some(x => /\s\|(\s|$)/.test(x))){ out.push(rows(L.items.map(x => x.split('|')), L.tag, inl)); return; }
      if(end && !kw && L.items.length === 1 && mk0(L.items[0]).length < 40) return;   // the first words of a list still being written: a row or a bullet, known in a moment
      if(end && !kw && /^[^:]{2,90}:(\*\*)?\s+\D{0,12}\d/.test(L.items[0])) return;   // still being written, and it may become a table: it appears whole, it never jumps from one shape to the other
      if(fs.every(f => f && f.ps.length > 1)){ const T = asTable(fs); if(T){ out.push(table(T, inl)); return; } }
      if(fs.some(f => f && f.ps.length > 1) && fs.every(Boolean)){ out.push(rows(fs.map(f => { const m = Math.max(0, f.ps.findIndex(p => CHG.test(mk0(p)))); return [f.h, f.ps[m], f.ps.filter((p, k) => k !== m).join(' · ')]; }), L.tag, inl)); return; }
      out.push(`<${L.tag}>${L.items.map(x => `<li>${inl(x)}</li>`).join('')}</${L.tag}>`); };
    let tb = null; const endTb = end => { if(!tb) return; const T = tb; tb = null; if(end && !kw) return; if(T.length > 1 && T[0].length > 1) out.push(table(T, inl)); else T.forEach(r => out.push(`<p>${inl(r.join(' '))}</p>`)); };
    s.split('\n').forEach((line, li, all) => {
      if(/^\s*\|/.test(line)){ endPara(); endList(); bold = null; const r = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim()); if(!r.every(x => /^:?-*:?$/.test(x))) (tb = tb || []).push(r); return; }
      endTb();
      const ul = line.match(/^\s*[-•*]\s+(.*)$/), ol = !ul && line.match(/^\s*\d{1,2}[.)]\s+(.*)$/);
      if(ul || ol){ endPara(); const it = (ul || ol)[1].trim(), nx = all[li + 1] || '', dent = l => l.match(/^\s*/)[0].length;
        if(/^\s*[-•*]\s/.test(nx) && dent(nx) > dent(line) && /^(\*\*.+\*\*:?|[^*]+:)$/.test(it) && mk0(it).length <= 60){ endList(); bold = null; out.push(ttl(it.replace(/\*\*/g, '').replace(/:$/, ''))); return; }   // a name with its own, deeper bullets
        if(bold != null){ if(!list) out[out.length - 1] = ttl(bold); bold = null; }
        const tag = ul ? 'ul' : 'ol'; if(list && list.tag !== tag) endList(); if(!list) list = { tag, items: [] }; list.items.push((ul || ol)[1]); return; }
      if(!line.trim()){ endPara(); endList(); return; }
      endList(); para.push(line.trim()); });
    endPara(); endList(true); endTb(true);
    return nums(out.join(''));
  }
  // owner, 9 Dec 2026 (premium answers): amounts with a unit ("96 g", "2,400 kcal", "+5 kg", "3 sets") stand out, in text only (never inside a tag)
  const NUM = /((?:\d+(?:[.,]\d+)*\s?(?:-|\u2013|to|έως)\s?)?[+\u2212-]?\d+(?:[.,]\d+)*\s?(?:g|kg|kcal|cal|ml|l|%|reps?|sets?|min|mins|minutes|hours?|h|days?|weeks?|γρ|κιλά|θερμίδες|σετ|επαναλήψεις|λεπτά|ώρες|μέρες|εβδομάδες))(?![\p{L}\d])/gu;
  // only a result (a %, a + or −) is coloured; other amounts are a little stronger, times stay plain (owner, 2 Jan 2027: everything in colour = nothing stands out)
  const numC = v => /^[\u2212-]/.test(v) ? 'cnum dn' : /%|^[+\u2212-]/.test(v) ? 'cnum up' : /(min|mins|minutes|hours?|h|days?|weeks?|λεπτά|ώρες|μέρες|εβδομάδες)$/.test(v) ? 'cnum tm' : 'cnum';
  const nums = h => h.replace(/>([^<]+)</g, (m, x) => '>' + x.replace(NUM, v => `<b class="${numC(v)}">${v}</b>`) + '<');
  // a reply that came as one long block gets breathing room: short paragraphs of about 2 sentences (lists and paragraphs Coach wrote stay as they are)
  function airy(t0){ const s = String(t0 || '').trim(); if(s.includes('\n') || s.length < 260) return s;
    const ss = s.split(/(?<=[.!?;])\s+(?=[\p{Lu}\p{N}"«(])/u); if(ss.length < 3) return s;
    const out = []; let p = ''; ss.forEach(x => { if(p && (p.length + x.length > 220 || p.split(/[.!?;]\s/).length > 2)){ out.push(p); p = x; } else p = p ? p + ' ' + x : x; }); if(p) out.push(p);
    return out.join('\n\n'); }
  // replies come in word by word (Reduce Motion: at once); the keywords are coloured once the reply is complete. done() when it is all there.
  function stream(c, m, done){
    const fin = () => { if(done) done(); };
    if(rmo() || !m.text || cur !== c.id && !(cur && chat(cur) === c)){ fin(); return; }
    const parts = m.text.split(/(\s+)/); if(parts.length < 6){ fin(); return; }
    m.sw = 0; const step = Math.max(2, Math.ceil(parts.length / 120)) * 2;   // long replies go a little faster (about 2 s at most)
    const el = () => document.querySelector(`#coachList [data-mk="${m.mk}"]`);
    { const e = el(); if(e){ e.innerHTML = ''; e.setAttribute('data-streaming', ''); } }   // drawn in full a moment ago: start from nothing
    const tick = () => { if(m.sw == null) return; m.sw = Math.min(parts.length, m.sw + step); const e = el();
      if(m.sw >= parts.length){ delete m.sw; if(e){ e.innerHTML = fmtReply(m.text, true, false, m.kwa); e.removeAttribute('data-streaming'); } }
      else if(e) e.innerHTML = fmtReply(parts.slice(0, m.sw).join(''), false);
      pinKeep();   // the question stays at the top; the answer grows under it (nothing jumps to the end)
      if(m.sw != null) setTimeout(tick, 35); else fin(); };
    setTimeout(tick, 35);
  }
  // ---- one thing at a time: the next held message is shown when the one before it is done (text written out / card animation finished) ----
  const FLOW = new WeakMap();   // a card's graphs draw in once, when it first shows (ui.js graphFlow); the chat's redraws carry the move on
  const POP = 420;   // a card's entrance (theme.css .cpop)
  function reveal(c){
    if(c.rv) return; c.rv = true; const l = $('coachList'); if(l) l.setAttribute('data-revealing', '');
    const end = () => { c.rv = false; const l2 = $('coachList'); if(l2 && !c.msgs.some(x => x.hold)) l2.removeAttribute('data-revealing'); if(cur && chat(cur) === c) pinKeep(); };
    const step = () => {
      if(c.busy){ end(); return; }   // still answering: the rest comes once the answer is complete
      const m = c.msgs.find(x => x.hold); if(!m){ end(); return; }
      if(!(cur && chat(cur) === c)){ c.msgs.forEach(x => { delete x.hold; delete x.sw; }); end(); return; }   // not on screen: everything at once
      delete m.hold;
      if(m.cards || m.note){ m.pop = !rmo(); if(m.cards) FLOW.set(m, performance.now()); draw(); if(!m.pop){ step(); return; } setTimeout(() => { delete m.pop; const e = document.querySelector(`#coachList [data-pk="${m.pk}"]`); if(e) e.classList.remove('cpop'); step(); }, POP); return; }
      if(m.inst){ delete m.inst; draw(); step(); return; }   // Coaches 4.0: they already watched it being written
      draw(); stream(c, m, step); };
    step();
  }
  // ---- the question at the top: after you send, your message glides to the top and stays there while the answer is written under it;
  // a scroll of your own lets go. A blank space at the end makes room for it (so short answers can sit under the question too). ----
  function pinTo(c, mid, smooth){ c.pin = mid; c.pinS = !!smooth; pinKeep(); }
  function pinKeep(){ const c = cur && CH[cur], l = $('coachList'); if(!c || !l || !c.pin || c.view) return;
    const me = l.querySelector(`[data-mid="${c.pin}"]`); if(!me){ return; }
    let sp = l.querySelector('.cspace'); if(!sp){ sp = document.createElement('div'); sp.className = 'cspace'; sp.setAttribute('aria-hidden', 'true'); l.appendChild(sp); }
    sp.style.height = '0px'; const pt = parseFloat(getComputedStyle(l).paddingTop) || 0, top = Math.max(0, me.offsetTop - pt);
    const h = Math.max(0, l.clientHeight - (l.scrollHeight - top)); sp.style.height = h + 'px'; c.spH = h;
    if(Math.abs(l.scrollTop - top) > 1){ if(c.pinS && !rmo()){ c.pinS = false; c.pinMoving = true; l.scrollTo({ top, behavior: 'smooth' }); setTimeout(() => { c.pinMoving = false; pinKeep(); }, 450); } else if(!c.pinMoving) l.scrollTop = top; } }
  function unpin(){ const c = cur && CH[cur]; if(c && c.pin){ c.pin = null; } }
  const isBot = m => m && m.who === 'bot';
  function msgHtml(m, prev, k, ro){
    if(m.who === 'me'){
      if(m.kw) return `<div class="cmsg me"${m.mid ? ` data-mid="${esc(m.mid)}"` : ''}><div class="cme cq" data-copy>${svgIcon('qmark', 16, 2.2)}<span>${esc(m.text)}</span></div></div>`;   // a keyword question: outlined, faint
      return `<div class="cmsg me"${m.mid ? ` data-mid="${esc(m.mid)}"` : ''}><div class="cme" data-copy>${imgsOf(m).length ? `<span class="cimgs${imgsOf(m).length > 1 ? ' many' : ''}">${imgsOf(m).map(d => `<img class="cimg" src="data:image/jpeg;base64,${d}" alt="">`).join('')}</span>` : ''}${m.text ? `<span>${esc(m.text)}</span>` : ''}</div></div>`; }
    const head = isBot(prev) ? '' : lbl(k);   // the label only on the first of back-to-back Coach messages
    if(m.work) return `<div class="cmsg bot">${isBot(prev) ? '' : lbl(k, true)}<div class="ctext cwork${m.live ? ' clive' : ''}" role="status"${m.live ? ' data-streaming' : ''}>${m.live ? fmtReply(m.live, false) : `<span class="cst">${esc(AI.untail(m.status || t('aiThinking')))}</span>${AI.dots()}`}</div></div>`;
    const byA = /^[a-z]{2,12}$/.test(m.by || '') ? ` data-by="${m.by}"` : '';   // a handed-over answer (food ↔ gym): no label with one Coach, kept as a marker
    if(m.opts) return m.gone || ro ? '' : `<div class="cmsg bot copts"><div class="ccacts">${m.opts.map(o => `<button type="button" class="cschip" data-cst="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;   // Coaches 3.0 A9
    if(m.cards){ if(!m.pk) m.pk = uid(); return `<div class="cmsg bot${m.pop ? ' cpop' : ''}"${byA} data-pk="${m.pk}">${head}<div class="ccards">`+ `${m.cards.map(cardHtml).join('')}</div></div>`; }
    if(m.note){ if(!m.pk) m.pk = uid(); return `<div class="cmsg bot cnote${m.pop ? ' cpop' : ''}" data-pk="${m.pk}"><div class="ctext"><small>${svgIcon('check', 12, 2.4)} ${esc(m.text)}</small></div></div>`; }   // Coaches 2.0: "Remembered: …"
    if(!m.mk) m.mk = uid();
    const sa = m.sw != null ? ' data-streaming' : '';   // still coming in (tests wait for it to finish)
    const body = m.sw != null ? fmtReply(m.text.split(/(\s+)/).slice(0, m.sw).join(''), false) : fmtReply(m.text, !m.first && !m.err, ro, m.kwa);
    const retry = m.err && !ro ? `<div class="ccacts">${m.nokey ? `<button type="button" class="ccbtn pill" data-aisetup="1">${esc(t('aiSetupBtn'))}</button>` : ''}<button type="button" class="ccbtn pill" data-retry="${m.mk}">${esc(t('coachRetry'))}</button></div>`   // Learning 1.0 batch 5: no key → Set Up Free AI
      : m.mem && !ro ? `<div class="ccacts cmemrow"><small class="cmemtag">${esc(t('coachMemTag'))}</small><button type="button" class="ccbtn pill" data-retry="${m.mk}">${esc(t('coachAskFresh'))}</button></div>` : '';   // Coaches 3.0 A8
    const tone = /^(recover|progress|plain)$/.test(m.tone || '') ? ` ctone t-${m.tone}` : '';   // a coloured Gym Coach tip
    return `<div class="cmsg bot"${byA}>${head}<div class="ctext${tone}" data-copy data-mk="${m.mk}"${sa}>${body}</div>${retry}</div>`;
  }
  // the quick-reply chips above the box (cfg.starters, or the section's own); a tap sends its question
  function chips(){ const el = $('coachChips'); if(!el) return; const c = cur && CH[cur];
    const own = (val(cfg(cur).starters) || []).map(x => typeof x === 'string' ? { l: x, q: x } : x), l = [...QR[kindOf(cur) === 'gym' ? 'gym' : 'chef'](), ...own].filter((x, i, a) => a.findIndex(y => y.l === x.l) === i).slice(0, 5);
    el.innerHTML = !c || c.view ? '' : l.map(x => `<button type="button" class="cschip" data-cst="${esc(x.q)}"${x.g ? ` data-cg="${esc(x.g)}"` : ''}>${esc(x.l)}</button>`).join('');
    el.classList.toggle('hide', !el.childElementCount); el.setAttribute('aria-label', t('coachMy')); }
  // [label, question, the card that always comes with its answer (drawn from your records; none when the data is missing)]
  const QR = { chef: () => [['qrLogToday', 'qrLogTodayQ', 'macros'], ['qrMacros', 'qrMacrosQ', 'kcal'], ['qrEat', 'qrEatQ', 'macros']].map(([l, q, g]) => ({ l: t(l), q: t(q), g })),
    gym: () => [['qrDeload', 'qrDeloadQ', 'recovery'], ['qrProgress', 'qrProgressQ', 'progress'], ['qrRecovered', 'qrRecoveredQ', 'recovery']].map(([l, q, g]) => ({ l: t(l), q: t(q), g })) };
  // an old day's chat (read-only): what was saved that day, from the archive (cards come back as their titles)
  function oldMsgs(c){ const r = typeof AthleteChats !== 'undefined' ? AthleteChats.get(c.id, c.view) : null;
    return r ? r.msgs.map(x => ({ who: x.who, text: x.text, kw: x.kw || null })) : []; }
  function draw(){
    if(!cur) return; const c = CH[cur], el = $('coachList'); if(!c || !el) return;
    const k = kindOf(cur), stick = el.scrollHeight - el.scrollTop - el.clientHeight < 80 || !el.childElementCount;
    const aiSay = `<p class="hint caisay">${esc(t('coachAiSay'))}</p>`;   // the first thing in every chat: this is an AI, no doctor
    if(c.view){ const ms = oldMsgs(c);
      el.innerHTML = aiSay + (ms.length ? ms.map((m, i) => msgHtml(m, ms[i - 1], k, true)).join('') : `<p class="hint cempty">${esc(t('coachOldEmpty'))}</p>`); return; }
    const from = c.showAll ? 0 : Math.max(0, c.msgs.length - VIS);   // older messages stay in the chat (and with the AI), they are just not drawn
    const ms = c.msgs.slice(from).filter(m => !m.hold);   // held = not its turn yet (reveal)
    el.innerHTML = aiSay + (from ? `<button type="button" class="coachmore" data-more>${esc(t('coachMore', { n: from }))}</button>` : '') + ms.map((m, i) => msgHtml(m, ms[i - 1], k)).join('')
      + (c.spH ? `<div class="cspace" aria-hidden="true" style="height:${c.spH}px"></div>` : '');
    c.msgs.forEach(m => (m.cards || []).forEach(x => { if(!x.pt) return; const s = el.querySelector(`[data-cid="${x.cid}"] svg[data-ix]`); if(!s) return; const i = JSON.parse(s.dataset.ix).findIndex(q => q[0] === x.pt[0]); if(i > -1) chartAt(s, i); }));   // the touched point stays through a redraw
    ms.forEach(m => { if(FLOW.has(m)) graphFlow(el.querySelector(`[data-pk="${m.pk}"]`), FLOW.get(m)); });
    if(c.rv || c.msgs.some(x => x.hold)) el.setAttribute('data-revealing', ''); else el.removeAttribute('data-revealing');
    if(c.pin) pinKeep(); else if(stick && !c.spH) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  }
  // the title: the chat's date ("Tue, 1 Dec"; the year only when it is not this year); a tap opens the calendar of chats
  const liveDay = c => typeof AthleteChats !== 'undefined' ? AthleteChats.current(c.id) : (typeof todayKey === 'function' ? todayKey() : new Date().toISOString().slice(0, 10));
  function dayLabel(k){ const d = new Date(k + 'T12:00:00'), loc = lang === 'el' ? 'el-GR' : 'en-GB', cap = x => x.charAt(0).toUpperCase() + x.slice(1);
    const wd = cap(d.toLocaleDateString(loc, { weekday: 'short' }).replace(/\.$/, '')), mo = cap(d.toLocaleDateString(loc, { month: 'short' }).replace(/\.$/, ''));
    return `${wd}, ${d.getDate()} ${mo}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; }
  function head(){ const c = CH[cur], day = c.view || liveDay(c), tb = $('coachT'); tb.textContent = dayLabel(day); tb.setAttribute('aria-label', t('coachDateA', { d: dayLabel(day) }));
    const f = cfg(cur), ph = val(f.placeholder) || t('coachPh'); $('coachIn').placeholder = ph; $('coachIn').setAttribute('aria-label', ph);
    $('coachCam').classList.toggle('hide', !f.camera); $('coachForm').classList.toggle('cam', !!f.camera); pickClose();
    $('coachCam').innerHTML = `<i class="cc">${svgIcon('camera', 21, 2)}</i>` + (f.scan ? `<i class="cx">${svgIcon('x', 20, 2.4)}</i>` : '');   // 0.7.11 #1: the twin of Send; with a scanner it turns into a close X while the circles are out
    $('coachCam').classList.toggle('two', !!f.scan); $('coachCam').setAttribute('aria-label', t(f.scan ? 'coachPickA' : 'coachPhoto'));
    // an old day: read-only, the box is replaced by Back to Today
    $('coachForm').classList.toggle('hide', !!c.view); $('coachOld').classList.toggle('hide', !c.view); chips();
    // the Gym Coach chats opened from a header robot fill the screen; his face sits in the top right corner of the title row
    const hd = document.querySelector('#ovCoach .chead'); let rb = hd.querySelector('.chrobot');
    if(HEAD(cur)){ if(!rb){ rb = document.createElement('span'); rb.className = 'chrobot'; rb.setAttribute('aria-hidden', 'true'); hd.appendChild(rb); } if(!rb.firstChild) rb.innerHTML = AI.robot(kindOf(cur), 46); }
    else if(rb) rb.remove(); }
  // the calendar of chats (today.js logCalOpen in chat mode): dots on days with a chat, other days dimmed; a day opens read-only, today goes back
  function calendar(){ if(!cur || typeof logCalOpen !== 'function') return; const c = CH[cur], live = liveDay(c);
    const has = new Set(typeof AthleteChats !== 'undefined' ? AthleteChats.days(c.id) : []); has.add(live);
    Phone.haptic(); logCalOpen({ day: c.view || live, live, has, sec: kindOf(cur) === 'gym' ? 'gym' : 'food', pick: k => view(k === live ? null : k) }); }
  function view(day){ if(!cur) return; const c = CH[cur]; if(c.view === (day || null)) return; c.view = day || null; head(); draw();
    requestAnimationFrame(() => { const l = $('coachList'); l.scrollTop = c.view ? 0 : l.scrollHeight; }); }

  // ---- the box: grows with the text up to 3 lines (then it scrolls); send is dimmed until there is something to send ----
  function grow(){ const ta = $('coachIn'); ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 3 * 21 + 18) + 'px';   // owner 2026-12-15: at most 3 lines, then it scrolls
    $('coachSend').disabled = !ta.value.trim() && !(cur && CH[cur] && CH[cur].imgs && CH[cur].imgs.length); }
  function fit(){ const ov = $('ovCoach'), vv = window.visualViewport; if(!ov) return; if(!vv){ lay(); return; }   // the box stays above the keyboard
    ov.style.setProperty('--cvh', vv.height + 'px'); ov.style.setProperty('--cvt', vv.offsetTop + 'px'); ov.classList.toggle('kb', vv.height < window.innerHeight * .8); lay(); }
  // photos waiting above the box (item 14): each with a remove button, and one more tile to add another (up to PHOTOS)
  const PHOTOS = 4;
  function preview(){ const c = cur && CH[cur], p = $('coachPrev'), im = c && c.imgs || [];
    const plus = im.length && im.length < PHOTOS ? 1 : 0, n = im.length + plus, m = ((n - 1) / 2).toFixed(2), J = i => `--j:${n - 1 - i};--m:${m}`;   // a hand of cards: the + card on top, on the right
    p.innerHTML = im.map((d, i) => `<span class="fc cpimg" style="${J(i)}"><img src="data:image/jpeg;base64,${d}" alt=""><button type="button" data-cpx="${i}" aria-label="${esc(t('remove'))}">${svgIcon('x', 12, 2.6)}</button></span>`).join('')
      + (plus ? `<button type="button" class="fc cpadd" style="${J(im.length)}" data-cpadd aria-label="${esc(t('coachAddPhoto'))}">${svgIcon('plus', 20, 2.2)}</button>` : '');
    p.classList.toggle('hide', !im.length); if(!im.length) p.classList.remove('open'); p.setAttribute('aria-expanded', String(p.classList.contains('open'))); $('coachForm').classList.toggle('hasimg', !!im.length);   // owner: photos waiting → no quick question pills
    const ph = im.length ? t('coachPhCmt') : val(cur && cfg(cur).placeholder) || t('coachPh'); $('coachIn').placeholder = ph; grow(); }
  const imgsOf = m => [].concat(m && m.img || []);
  // owner, 8 Dec 2026: a coach with a scanner too (Food Coach) has one camera / scan button. Pressing it pops two circles out of it;
  // slide the finger onto one and let go (or tap one): Photo for the AI, or Scan a barcode. The shared drag helper follows the finger;
  // where the circles are is read once when they open, never while the finger moves.
  function pickPhoto(){ $('coachFile').value = ''; $('coachFile').click(); }
  function pickRun(k){ pickClose(); if(!cur) return; Phone.haptic();
    if(k === 'cam') pickPhoto(); else if(k === 'scan'){ const f = cfg(cur).scan; minimize(); if(typeof f === 'function') setTimeout(f, 60); } }
  let pickR = null; const PICK_AT = { cam: [0, -84], scan: [64, -58] };   // px from the button, the same as in theme.css (.cpick.open)
  function pickOpen(){ const p = $('coachPick'); if(p.classList.contains('open')) return; p.querySelector('[data-cpk="cam"]').innerHTML = svgIcon('camera', 24, 2) + `<b>${esc(t('coachPkPhoto'))}</b>`;
    p.querySelector('[data-cpk="scan"]').innerHTML = svgIcon('scan', 24, 2) + `<b>${esc(t('coachPkScan'))}</b>`;
    p.classList.add('open'); p.querySelectorAll('.cpk').forEach((b, i) => pickFly(b, true, i * 55)); $('coachCam').classList.add('on'); p.setAttribute('aria-hidden', 'false'); p.querySelectorAll('.cpk').forEach(b => { b.tabIndex = 0; }); Phone.haptic();
    const o = p.getBoundingClientRect();   // where they land (they are still flying out now): the box + their offsets
    pickR = [...p.querySelectorAll('.cpk')].map(b => { const [dx, dy] = PICK_AT[b.dataset.cpk]; return { k: b.dataset.cpk, b, r: { left: o.left + dx, right: o.left + dx + o.width, top: o.top + dy, bottom: o.top + dy + o.height } }; }); }
  // 0.7.11 #1 (Petros: smooth, premium): each circle flies on a curve (a quadratic path bending outward) driven by one damped spring, sampled
  // into keyframes so it runs on the compositor with no stop half way; out = spring with a soft overshoot, back = a quick ease-in along the same curve
  const PICK_C = { cam: [-30, -46], scan: [12, -62] };   // the curve's bend for each circle (px from the button)
  function pickFly(b, out, delay){ if(rmo()) return; const k = b.dataset.cpk, [tx, ty] = PICK_AT[k], [cx, cy] = PICK_C[k];
    const at = p => { const q = 1 - p; return [2 * q * p * cx + p * p * tx, 2 * q * p * cy + p * p * ty]; };
    const frame = (p, op) => { const [x, y] = at(p), sc = .3 + .7 * Math.min(1.04, p); return { transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${sc.toFixed(3)}) rotate(${((1 - Math.min(1, p)) * -40).toFixed(1)}deg)`, opacity: op }; };
    const ks = []; let T;
    if(out){ const K = 240, C = 2 * Math.sqrt(K) * .62, dt = 1 / 120; let p = 0, u = 0, t = 0; const pts = [];
      while(t < 1.2){ pts.push([t, p]); u += (-K * (p - 1) - C * u) * dt; p += u * dt; t += dt; if(t > .2 && Math.abs(p - 1) < .002 && Math.abs(u) < .02) break; } pts.push([t, 1]); T = t;
      pts.forEach(([tt, pp]) => ks.push({ ...frame(pp, Math.min(1, tt / .09).toFixed(3)), offset: tt / T })); }
    else { T = .24; for(let i = 0; i <= 24; i++){ const u = i / 24, p = 1 - u * u * u; ks.push({ ...frame(p, Math.min(1, (1 - u) / .35).toFixed(3)), offset: u }); } }
    b.getAnimations().forEach(a => a.cancel()); b.animate(ks, { duration: T * 1000, delay: delay || 0, easing: 'linear', fill: 'backwards' }); }
  let pickWas = false;   // pickWas: the circles were already out when the finger came down on the button (that press folds them back)
  function pickClose(){ const p = $('coachPick'); if(!p) return; const was = p.classList.contains('open'); p.classList.remove('open'); $('coachCam').classList.remove('on');
    if(was) p.querySelectorAll('.cpk').forEach((b, i) => pickFly(b, false, i ? 0 : 30));   // 0.7.11 #1: they fly back into the button along the same curves
    p.setAttribute('aria-hidden', 'true'); p.querySelectorAll('.cpk').forEach(b => { b.tabIndex = -1; b.classList.remove('hov'); }); pickR = null; }
  const pickAt = (x, y) => (pickR || []).find(o => x >= o.r.left - 14 && x <= o.r.right + 14 && y >= o.r.top - 14 && y <= o.r.bottom + 14) || null;
  function pickWire(){ const cam = $('coachCam'), p = $('coachPick'); let hov = null;
    cam.addEventListener('pointerdown', e => { pickWas = p.classList.contains('open'); if(!pickWas && cam.classList.contains('two') && (e.pointerType !== 'mouse' || e.button === 0)) pickOpen(); });
    cam.addEventListener('click', () => { if(!cam.classList.contains('two')){ pickPhoto(); return; }
      if(pickWas){ pickWas = false; Phone.haptic(); pickClose(); return; }   // 0.7.11 #1 (Petros): pressing it again folds the circles back in
      if(!p.classList.contains('open')) pickOpen(); });   // a tap: the circles stay open to tap
    dragger(cam, { slop: 4, claim: () => cam.classList.contains('two'),
      move: s => { const o = pickAt(s.x, s.y), k = o && o.k; if(k === hov) return; hov = k; (pickR || []).forEach(z => z.b.classList.toggle('hov', z.k === k)); if(k) Phone.haptic(); },
      end: (s, ok) => { const k = hov; hov = null; if(ok && k) pickRun(k); else pickClose(); } });
    p.addEventListener('click', e => { const b = e.target.closest('[data-cpk]'); if(b) pickRun(b.dataset.cpk); });
    document.addEventListener('pointerdown', e => { if(p.classList.contains('open') && !e.target.closest('#coachPick, #coachCam')) pickClose(); }, true); }

  // again: { text, img } to send once more (Retry), instead of what is in the box
  async function send(again){
    if(!cur) return; const id = cur, c = CH[id], ta = $('coachIn'); if(c.view) return; micOff();
    const text = again ? again.text : ta.value.trim(), ims = again ? imgsOf(again) : (c.imgs || []).slice(), img = ims.length ? (ims.length === 1 ? ims[0] : ims) : null;   // one photo stays one string, several go as a list
    if(!text && !img) return;
    if(c.busy){ toast(t('aiStill'), undefined, undefined, 'coach'); return; }
    if(!again){ ta.value = ''; c.draft = ''; c.imgs = []; preview(); }
    if(dayReset(id)){ c.msgs = []; head(); }   // the first message of a new day starts a fresh chat (the old one is in the archive)
    const at = Date.now(), mid = typeof uid === 'function' ? uid() : at.toString(36);
    c.msgs.forEach(m => { if(m.opts) m.gone = true; });   // Coaches 3.0 A9: the last answer buttons go once you write (kept for the coach as words)
    c.msgs.push({ who: 'me', text, img, at, mid }); const i0 = c.msgs.length; c.q = { text, img, mid };   // what Repeat sends again
    // offline: a friendly line with Retry, no AI call
    if(typeof navigator !== 'undefined' && navigator.onLine === false){ const h = !img && memHit(id, text);   // A8: offline, a past answer to the same question
      c.msgs.push(h ? memMsg(id, h, { text, img, mid }) : { who: 'bot', text: t('coachOffline'), err: true, rt: { text, img, mid } }); draw(); keepMsgs(id); return; }
    // A8: online, a clear question asked before almost word for word → the past answer, no request (Ask The Coach gets a fresh one)
    { const h = !img && !again && cfg(id).send && AI.hasKey() ? memHit(id, text, { online: true }) : null;
      if(h){ c.msgs.push(memMsg(id, h, { text, img, mid })); draw(); pinTo(c, mid, true); keepMsgs(id); return; } }
    const w = { who: 'bot', work: true, status: t(img ? 'coachStPhoto' : 'aiThinking') }; c.work = w; c.msgs.push(w); c.busy = true; c.spH = 0; draw(); pinTo(c, mid, true);
    if(typeof AthleteChats !== 'undefined') try{ AthleteChats.touch(c.id, at); }catch(e){}   // the 2-hour grace starts / extends
    // Athlete OS: this coach is now answering this message (its context follows it). Coaches 2.0: the AI decides what to remember and
    // whether the other coach should answer (Supervisor.ask); no word rules here.
    if(text && typeof Supervisor !== 'undefined'){ let prev = ''; for(let k = c.msgs.length - 1; k >= 0 && !prev; k--){ const m = c.msgs[k]; if(m && m.who === 'bot' && !m.work && !m.note && typeof m.text === 'string') prev = m.text.slice(0, 600); }   // Learning 1.0 batch 1: the coach line a short "yes" answers
      Supervisor.begin(id, text, { mid, day: typeof AthleteChats !== 'undefined' ? AthleteChats.dayOf(at) : null, prev }); }
    let ch = api(c, null, id), f = cfg(id), done = null, ok = true;
    try{ await (f.send || talk)(text, ch, img);
      // the AI handed it over (once, never chained; no photo: photos stay with the coach that reads them): that coach answers here too
      const to = !img && typeof Supervisor !== 'undefined' ? Supervisor.handoff() : null;
      if(to && CFG[to] && CFG[to].send){ w.status = t('coachHandoff', { n: title(to) }); draw(); ch = api(c, to); await CFG[to].send(text, ch, null); } }
    catch(err){ ok = false; if(!(err && err.cancelled)){ const h = !img && memHit(id, text);   // A8: a past answer before "I didn't catch that"
        c.msgs.push(h ? memMsg(id, h, { text, img, mid }) : { who: 'bot', text: missText(err), err: true, rt: { text, img, mid }, ...(err && err.nokey ? { nokey: true } : {}) }); } }   // plain words, never the provider's error text; Repeat sends it again
    finally{ if(typeof Supervisor !== 'undefined') done = Supervisor.end();
      if(ok && done && done.reuse && text && !img && typeof AthleteMemory !== 'undefined' && AthleteMemory.answers) try{ AthleteMemory.answers.add(memKind(id), text, done.reuse, lang); }catch(e){}   // A8: kept for next time
      const mem = done && done.mem; if(mem) memNote(c, mem);
      // Learning 1.0 batch 1: a note change the user's own words did not say → a Yes / Keep It card (nothing changes until Yes)
      if(mem && mem.ask && mem.ask.length && typeof AthleteActions !== 'undefined' && AthleteActions.memAsk){ const cs = mem.ask.map(q => AthleteActions.memAsk(q, done.from || id)).filter(Boolean); if(cs.length) api(c, null, id).cards(cs); }
      // Coaches 2.0 (D18): changes the AI proposed → checked, then shown as Discard / Apply cards; nothing changes until Apply
      if(done && done.actions && done.actions.length && typeof AthleteActions !== 'undefined') done.actions.forEach(x => { const sp = Supervisor.spec(x.sp), r = AthleteActions.propose(x.list, sp && sp.topic === 'gym' ? 'gym' : 'food', { tools: x.tools });
        const ac = api(c, x.sp !== id && sp && Supervisor.spec(id) && sp.topic !== Supervisor.spec(id).topic ? x.sp : null, id);
        if(r.cards.length) ac.cards(r.cards); if(r.refused) ac.say(t('actCant', { n: r.refused })); });
      // Coaches 2.0 step 5: a chart the AI picked, drawn from the app's own records (no numbers from the AI); none when the data is missing
      // a quick-reply chip's own card comes too when the AI picked none of that kind (the chip asked for it)
      let specs = done && done.charts ? done.charts.map(x => x.spec) : [];
      // owner, 1 Jan 2027: the cards must answer what was asked (a general progress question never gets one exercise's graph)
      if(ok && text && kindOf(id) === 'gym' && typeof CoachCharts !== 'undefined' && CoachCharts.fit) try{ specs = CoachCharts.fit(specs, { text, reply: c.msgs.slice(i0).filter(m => m.who === 'bot' && m.text).map(m => m.text).join('\n') }); }catch(e){ console.warn('coach cards', e); }
      if(ok && again && again.chart && !specs.some(x => x && x.kind === again.chart)) specs.push({ kind: again.chart });
      if(specs.length && typeof CoachCharts !== 'undefined'){ const seen = new Set(); specs.slice(0, 3).forEach(x => { const g = CoachCharts.render(x); if(!g || seen.has(g.title)) return; seen.add(g.title); api(c, null, id).cards([{ cls: 'chartcard', title: g.title, body: g.html, ctx: chartCtx(x, g), spec: { ...x } }]); }); }
      c.busy = false; c.ctl = null; c.work = null; const i = c.msgs.indexOf(w); if(i > -1) c.msgs.splice(i, 1); pthink(id, false);
      place(c, i0);   // charts the reply marked with [[chart]] go between its paragraphs
      if(ok && done && done.options && done.options.length >= 2) c.msgs.push({ who: 'bot', opts: done.options, hold: true });   // Coaches 3.0 A9: tappable answers to the coach's question, last
      if(cur === id){ draw(); reveal(c); } else { c.msgs.forEach(x => { delete x.hold; }); const b = $('cb-' + id) || $('cp-' + id); if(b) b.classList.add('new'); } keepMsgs(id); }   // answered while shrunk: a dot on the bubble (or on the pill it went back into)
  }

  // "[[chart]]" lines in a reply: the answer's chart cards go there, in order (text, chart, text, chart); the rest stay after the text
  const MARK = /\n?[ \t]*\[\[chart\]\][ \t]*\n?/;
  function place(c, i0){
    const part = c.msgs.slice(i0), charts = part.filter(m => m.cards && m.cards.some(x => x.cls === 'chartcard'));
    const texts = part.filter(m => m.text && !m.cards && MARK.test(m.text)); if(!texts.length) return;
    const left = charts.slice(); charts.forEach(m => { const k = c.msgs.indexOf(m); if(k > -1) c.msgs.splice(k, 1); });
    texts.forEach(m => { const segs = m.text.split(MARK).map(x => x.trim()), out = [];
      segs.forEach((sg, n) => { if(sg) out.push({ ...m, text: sg, mk: uid() }); if(n < segs.length - 1 && left.length) out.push(left.shift()); });
      const k = c.msgs.indexOf(m); if(k > -1) c.msgs.splice(k, 1, ...out); });
    if(left.length) c.msgs.push(...left); }

  // Coaches 2.0: what was remembered from this message, as a small note in the chat ("Remembered: …"), with Undo in the toast
  function memNote(c, mem){
    const add = mem.added || [], drop = mem.dropped || [], closed = mem.closed || [];
    if(!add.length && !drop.length && !closed.length) return;
    const txt = add.length ? t('memNoted', { x: add.map(x => x.text).join('; ') }) : closed.length ? t('memHealed', { x: closed.map(x => x.text).join('; ') }) : t('memForgot');
    c.msgs.push({ who: 'bot', note: true, text: txt, hold: true });
    toast(t(add.length ? 'memSaved' : 'memForgot'), t('undo'), () => { add.forEach(x => AthleteMemory.remove(x.id)); AthleteMemory.restore(drop); closed.forEach(x => { x.open = true; delete x.closedAt; AthleteMemory.restore([]); });
      const i = c.msgs.findIndex(m => m.note && m.text === txt); if(i > -1){ c.msgs.splice(i, 1); draw(); } }, 'memory');
  }

  // Coaches 2.0: the soreness slider on a reportSoreness card — tap a number, or slide the knob with the shared drag helper (1:1, transform only;
  // the CSS transition settles it on the nearest number when let go)
  const cardById = cid => { const c = cur && CH[cur]; if(!c) return null; for(const m of c.msgs) for(const x of (m.cards || [])) if(x.cid === cid) return x; return null; };
  let SORE = null;
  function soreWire(){ const list = $('coachList'); if(!list || typeof AthleteActions === 'undefined') return;
    list.addEventListener('click', e => { const b = e.target.closest('.strack [data-sv]'); if(!b) return; const cd = cardById(b.closest('.ccard').dataset.cid);
      if(AthleteActions.soreSet(cd, +b.dataset.sv)){ Phone.haptic(); draw(); } });
    dragger(list, { axis: 'x', slop: 4, item: e => { const tk = e.target.closest('.strack'); return tk && !tk.closest('.ccard.done') ? tk : null; },
      start: st => { const tk = st.it, r = tk.getBoundingClientRect(), k = tk.querySelector('.sknob'), kr = k.getBoundingClientRect(); SORE = { tk, k, l: r.left, w: r.width, k0: kr.left - r.left, n: -1, cid: tk.closest('.ccard').dataset.cid }; tk.classList.add('drag', 'live'); },
      move: st => { const d = SORE; if(!d) return; const kw = d.w / 11, px = Math.max(0, Math.min(d.w - kw, d.k0 + st.dx)); d.k.style.transform = `translateX(${px}px)`;
        const n = Math.max(0, Math.min(10, Math.floor((px + kw / 2) / kw))); if(n !== d.n){ d.n = n; d.tk.querySelectorAll('.sn').forEach(b => b.classList.toggle('at', +b.dataset.sv === n)); Phone.vibrate(5); } },
      end: () => { const d = SORE; SORE = null; if(!d) return; d.tk.classList.remove('drag'); if(d.n >= 0 && AthleteActions.soreSet(cardById(d.cid), d.n)) draw(); } });
  }

  // Coaches 2.0 step 6: a check-in from AthleteCheckins, as a card: "Ask" sends its question to the coach (a normal message, so a user action),
  // Dismiss never shows that one again. A chart from the app's records may come with it.
  function checkin(id){
    if(typeof AthleteCheckins === 'undefined' || !cfg(id).send) return; const c = chat(id), coach = kindOf(id) === 'gym' ? 'gym' : 'food';
    if(c.busy || c.msgs.some(m => m.ci)) return;
    const ci = AthleteCheckins.next(coach); if(!ci) return; AthleteCheckins.shown(coach, ci);
    c.msgs.push(ciMsg(ci)); keepMsgs(id);   // saved with the chat at once: it is shown once a day, a restart must not lose it
  }
  // the check-in message: m.ci keeps its data ({ key, text, ask, chart }) so a chat's persist can save it and rebuild it after a restart (done = its answer)
  // every card needs its own cid for its buttons to work (Coaches 3.0 B1: check-in cards had none, so Ask / Dismiss did nothing)
  function ciMsg(ci, done){ const g = ci.chart && typeof CoachCharts !== 'undefined' ? CoachCharts.render(ci.chart, { plain: true }) : null;
    const day = /^\d{4}-\d{2}-\d{2}$/.test(ci.day || '') ? ci.day : null;   // Coaches 3.0 B1: "Was that everything?" → Yes / No, nothing sent to the AI
    if(day) return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, day }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, body: '', ...(done ? { done } : {}), actions: [
      { label: t('ciDayNo'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.markDay(day, false); AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciDayNoDone') }); } },
      { label: t('ciDayYes'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.markDay(day, true); AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciDayYesDone') }); } } ] }] };
    // Coaches 3.0 B2: a target change from the real maintenance → Show Me puts the usual Discard / Apply card (with Undo) in the chat
    if(ci.tgt && ci.tgt.gym && ci.tgt.rest) return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, tgt: ci.tgt }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, body: '', ...(done ? { done } : {}), actions: [
      { label: t('ciNotNow'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key, true); ch.update(cd, { done: t('ciDismissed') }); } },
      { label: t('ciShowMe'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; const r = typeof AthleteActions !== 'undefined' ? AthleteActions.propose([{ id: 'setTargets', args: ci.tgt, why: t('ciTgtWhy') }], 'food') : { cards: [] };
        AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciShown') }); if(r.cards.length) ch.cards(r.cards); } } ] }] };
    // Away Mode (js/away.js): Travelling / Sick start the pause from the day the routine broke, Just A Break counts as normal days; nothing sent to the AI
    if(ci.away && ci.away.from && typeof Away !== 'undefined'){ const aw = (k, o) => (cd, ch) => { if(cd.done) return; const r = Away.answer(k, { ask: { key: ci.key }, from: ci.away.from, last: ci.away.last, ...(o || {}) }); if(!r){ ch.update(cd, { done: t('actStale') }); return; }
        AthleteCheckins.dismiss(ci.key, k === 'break'); ch.update(cd, { done: r.text, ...(r.undo ? { undo: r.undo } : {}) }); };
      return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, away: ci.away }, cards: [{ cid: uid(), cls: 'cicard', title: t('awTitle'), sub: ci.text, body: '', ...(done ? { done } : {}), actions: ci.away.rev
        ? [{ label: t('awBack'), pill: true, run: aw('stop') }, { label: t('awStill'), primary: true, pill: true, run: aw('still') }]
        : [{ label: t('awBreak'), pill: true, run: aw('break') }, { label: t('awWhy_sick'), pill: true, run: aw('start', { why: 'sick' }) }, { label: t('awWhy_travel'), primary: true, pill: true, run: aw('start', { why: 'travel' }) }] }] }; }
    // owner 22 Dec 2026: a page they do not use yet → Open goes there (the chat shrinks into its bubble); nothing sent to the AI
    if(ci.page) return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, page: ci.page }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciPgTitle'), sub: ci.text, body: '', ...(done ? { done } : {}), actions: [
      { label: t('ciNotNow'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key, true); ch.update(cd, { done: t('ciDismissed') }); } },
      { label: t('ciPgOpen'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciPgDone') }); minimize();
        document.querySelectorAll('.overlay.open').forEach(o => { if(o.id !== 'ovCoach') close(o.id); }); go(ci.page); } } ] }] };
    // owner 8 Dec 2026: an odd jump → Recalibrate (profile.exCalib, with Undo) or Keep As Is; nothing sent to the AI
    if(ci.odd && ci.odd.exId) return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, odd: ci.odd }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, body: '', ...(done ? { done } : {}), actions: [
      { label: t('ciOddKeep'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciOddKeepDone') }); } },
      { label: t('ciOddCal'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; const o = ci.odd, m = profile.exCalib && typeof profile.exCalib === 'object' && !Array.isArray(profile.exCalib) ? profile.exCalib : (profile.exCalib = {}), was = m[o.exId];
        m[o.exId] = o.day; saveProfile(); AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciOddCalDone', { n: o.n }) });
        toast(t('ciOddCalDone', { n: o.n }), t('undo'), () => { if(was) m[o.exId] = was; else delete m[o.exId]; saveProfile(); }, 'reset'); } } ] }] };
    // Coaches 3.0 B5: a ready coach action (the lighter week) → Show Me puts its Discard / Apply card (with Undo) in the chat
    if(ci.act && ci.act.id) return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, act: ci.act }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, body: '', ...(done ? { done } : {}), actions: [
      { label: t('ciNotNow'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key, true); ch.update(cd, { done: t('ciDismissed') }); } },
      { label: t('ciShowMe'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; const r = typeof AthleteActions !== 'undefined' ? AthleteActions.propose([{ id: ci.act.id, args: ci.act.args, why: ci.act.why }], ci.act.coach === 'food' ? 'food' : 'gym') : { cards: [] };
        AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciShown') }); if(r.cards.length) ch.cards(r.cards); } } ] }] };
    // Learning 1.0 batch 2: the soreness check-in — the sets graph and the 0-10 slider in the card; Save keeps the rating (Undo), Not Now = nothing
    if(ci.sore && ci.sore.g && typeof AthleteActions !== 'undefined' && AthleteActions.soreSpec){ const sp = AthleteActions.soreSpec(ci.sore.g, ci.sore.x), pre = g ? g.html : '';
      return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: ci.chart || null, sore: ci.sore }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, sore: sp.sore, _pre: pre,
        body: done ? '' : pre + AthleteActions.soreHtml(null), ...(done ? { done } : {}), actions: [
        { label: t('ciNotNow'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key, true); ch.update(cd, { done: t('ciDismissed'), body: '' }); } },
        { label: t('ciSoreSave'), primary: true, pill: true, off: () => sp.sore.v == null, run(cd, ch){ if(cd.done || sp.sore.v == null) return; const u = sp.save(sp.sore.v);
          AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciSoreSaved', { n: sp.sore.v }), body: '', ...(u ? { undo: u } : {}) }); } } ] }] }; }
    // Coaches 3.0 B2: the age, once — a number box in the card; Skip never asks again
    if(ci.age) return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: null, age: true }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, ...(done ? { done } : {}),
      body: done ? '' : `<label class="ciagel"><span>${esc(t('ciAgeLbl'))}</span><input class="ciage" type="number" inputmode="numeric" min="13" max="100" step="1" aria-label="${esc(t('ciAgeLbl'))}"></label>`, actions: [
      { label: t('ciAgeSkip'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciAgeSkipped'), body: '' }); } },
      { label: t('ciAgeSave'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; const el = document.querySelector(`#coachList [data-cid="${cd.cid}"] .ciage`);
        if(!el || !AthleteCheckins.setAge(el.value)){ toast(t('ciAgeBad'), undefined, undefined, 'amount'); if(el) el.focus(); return; } AthleteCheckins.dismiss(ci.key); ch.update(cd, { done: t('ciAgeSaved', { n: Math.round(+el.value) }), body: '' }); } } ] }] };
    // Learning 1.0 batch 5: the Monday review — up to 3 "what I learned" lines and one tip, quietly under the chart
    const lw = Array.isArray(ci.learned) && ci.learned.length ? `<div class="cilearn"><b>${esc(t('ciLearnT'))}</b><ul>${ci.learned.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    const hn = ci.hint && ci.hint.text ? `<p class="cihint">${esc(ci.hint.text)}</p>` : '';
    return { who: 'bot', ci: { key: ci.key, text: ci.text, ask: ci.ask, chart: ci.chart || null, ...(lw ? { learned: ci.learned.slice(0, 3) } : {}), ...(hn ? { hint: { k: ci.hint.k, text: ci.hint.text } } : {}) }, cards: [{ cid: uid(), cls: 'cicard', title: t('ciTitle'), sub: ci.text, body: (g ? g.html : '') + lw + hn, ...(done ? { done } : {}), actions: [
      { label: t('ciDismiss'), pill: true, run(cd, ch){ if(cd.done) return; AthleteCheckins.dismiss(ci.key, true); ch.update(cd, { done: t('ciDismissed') }); } },
      { label: t('ciAsk'), primary: true, pill: true, run(cd, ch){ if(cd.done) return; ch.update(cd, { done: t('ciAsked') }); const ta = $('coachIn'); ta.value = ci.ask; ta.dispatchEvent(new Event('input')); send(); } } ] }] }; }

  // ---- Retry: the failed answer and its question go, and the question is sent again ----
  function retry(mk){ const c = cur && CH[cur]; if(!c || c.busy || c.kwBusy) return; const e = c.msgs.find(x => (x.err || x.mem) && x.mk === mk); if(!e || !e.rt) return;
    if(e.mem) try{ AthleteMemory.answers.drop(e.memC, e.mem); }catch(x){}   // A8: Ask The Coach — the past answer was not good enough: it goes, a fresh one comes
    c.msgs = c.msgs.filter(x => x !== e && !(x.who === 'me' && x.mid && x.mid === e.rt.mid));
    if(e.rt.kw) kwAsk(e.rt.kw, e.rt.text); else send({ text: e.rt.text, img: e.rt.img }); }

  // ---- keywords: a tap asks Coach in the chat (a faint outlined question + his answer); answers cached per keyword + language ----
  async function kwAsk(id, word){
    const c = cur && CH[cur]; if(!c || c.view || typeof CoachKw === 'undefined' || !CoachKw.byId(id)) return;
    if(c.kwBusy) return; const lg = lang === 'el' ? 'el' : 'en', key = `kw:${lg}:${id}`, big = typeof Store !== 'undefined' && Store.big ? Store.big : null;
    const q = String(word || CoachKw.label(id, lg)).trim(), ch = api(c, null, cur);
    const qm = uid(); c.msgs.push({ who: 'me', text: q, kw: id, at: Date.now(), mid: qm }); c.spH = 0; draw(); pinTo(c, qm, true);
    const hit = big && big.get(key);
    if(hit && hit.text){ ch.say(hit.text, { kwa: id }); keepMsgs(c.id); return; }   // cached: no AI call
    const w = { who: 'bot', work: true, status: t('aiThinking') }; c.msgs.push(w); c.kwBusy = true; draw();
    let text = null;
    try{ const r = await gemini(`${AI.voice(kindOf(cur) === 'gym' ? 'gym' : 'chef')}In ${lg === 'el' ? 'Greek' : 'English'}, explain what "${CoachKw.label(id, lg)}" means for someone who tracks food and lifts weights: 2 to 4 short sentences in plain words, then one practical tip. Keep it general (not about this user), so the same answer fits every time.
Return ONLY JSON: {"reply": string}`, null, null, null, { quiet: true, task: 'coachKw' });
      text = r && typeof r.reply === 'string' ? r.reply.trim().slice(0, 1200) : null; }
    catch(err){ c.msgs.push({ who: 'bot', text: missText(err), err: true, rt: { kw: id, text: q, mid: qm } }); }
    finally{ c.kwBusy = false; const i = c.msgs.indexOf(w); if(i > -1) c.msgs.splice(i, 1); }
    if(text){ if(big) big.put(key, { text, at: Date.now() }).catch(() => {}); ch.say(text, { kwa: id }); } else draw();
    keepMsgs(c.id);
  }

  // ---- long-press a message to copy it (no thumbs up / down) ----
  function copyWire(){ const list = $('coachList'); let tm = 0, x0 = 0, y0 = 0;
    const stop = () => { clearTimeout(tm); tm = 0; };
    list.addEventListener('pointerdown', e => { const el = e.target.closest('[data-copy]'); if(!el || e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; stop();
      tm = setTimeout(() => { tm = 0; const txt = (el.innerText || '').trim(); if(!txt) return; Phone.haptic(); Phone.copy(txt); toast(t('coachCopied'), undefined, undefined, 'copy'); el.classList.add('copied'); setTimeout(() => el.classList.remove('copied'), 400); }, 500); });
    list.addEventListener('pointermove', e => { if(tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) stop(); }, { passive: true });
    ['pointerup', 'pointercancel', 'scroll'].forEach(n => list.addEventListener(n, stop, { passive: true }));
    list.addEventListener('contextmenu', e => { if(e.target.closest('[data-copy]')) e.preventDefault(); }); }

  // ---- open / shrink into the bubble (Refinements, change 13) ----
  // ONE component for both coaches: Food Coach (pill beside Log Food) and Gym Coach (pill beside Create a Workout) behave the same.
  // Tap the pill: it turns into the robot bubble. Tap the bubble (wherever it rests): it glides to a fixed spot at the top right and the
  // chat opens as a big panel hanging from that corner; the panel starts growing about half way through the glide (one movement).
  // Closing is the reverse: the panel shrinks first and the bubble glides back to exactly where it rested as the panel finishes.
  // Only transform and opacity move; the resting spot is its left/top (ai.js place), so nothing extra is saved. Reduce Motion: a fade, the bubble jumps.
  // Chats opened from a header robot (live workout, Start Workout window) never make a bubble: the window hangs from that robot, as before.
  const HEAD = id => id === 'gymlive' || id === 'gymstart';
  const GLIDE = 300, LAG = 130, SPRING = 'cubic-bezier(.3,1.3,.6,1)';   // the glide; the panel starts LAG ms in (theme.css --cgd)
  const tr = (x, y, s) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${s != null ? ` scale(${s})` : ''}`;
  let spot = null;   // the bubble's top-left at the top right corner while its chat is open (set by lay)
  function open_(id, first, from){
    const c = chat(id), ov = $('ovCoach'), sh = ov.querySelector('.sheet'), again = ov.classList.contains('open');
    dayReset(id);   // Coaches 2.0: a new day (and away > 2 hours after midnight) → a fresh chat
    checkin(id);   // Coaches 2.0 step 6: at most one check-in per coach per day (plain-code rules, no AI call)
    if(!c.msgs.length && cfg(id).persist){ try{ const m = cfg(id).persist.load(id, api(c)); if(Array.isArray(m) && m.length) c.msgs = m; }catch(e){ console.warn('coach persist', e); } }   // back after a restart (Food Coach 2.0: load gets the chat, for its cards)
    if(!c.msgs.length || (first && c.msgs.length === 1 && c.msgs[0].first)) c.msgs = [{ who: 'bot', text: first || firstMsg(id), first: true }];
    else if(cfg(id).share){ const hi = first || firstMsg(id), last = c.msgs[c.msgs.length - 1];   // another door into the same conversation: its own opening message (and chips) comes in, the talk goes on
      const was = c.entry && c.entry !== id ? (val(cfg(c.entry).first) || firstMsg(c.entry)) : null;   // the door you came from greets the same: nothing new to say
      if(c.entry !== id && was !== hi && !(last && last.first && last.text === hi)) c.msgs.push({ who: 'bot', text: hi, first: true }); }
    c.entry = id; c.view = null; c.pin = null; c.spH = 0;   // always opens on the live chat, nothing held at the top
    if(cur && cur !== id){ keep(); const ob = $('cb-' + cur); if(ob && ob._pill) ob.remove(); else if(ob){ ob._home = false; glide(ob, false); } }   // the other coach's bubble goes back to its spot (or its pill)
    const fresh = !!from && !HEAD(id) && !has(id), b = HEAD(id) ? null : bubble(id); if(fresh) b._pill = true;   // owner 22 Dec 2026: opened from the pill = closes back into the pill, until the bubble is moved
    if(b){ b._home = true; b.classList.remove('new', 'alert'); } const pl = $('cp-' + id); if(pl) pl.classList.remove('new', 'alert');   // B6: the dot goes once opened
    anc = HEAD(id) ? [...document.querySelectorAll('.sescoach')].find(e => e.getClientRects().length) || null : null;
    cur = id; head(); $('coachIn').value = c.draft || ''; preview(); draw();
    if(!again) AI.mood(HEAD(id) ? document.querySelector('#ovCoach .chrobot') : b, 'hello', 1600);   // owner 2026-12-15: the coach says hello as its chat opens
    sh.getAnimations().forEach(a => a.cancel()); sh.style.transform = '';
    sh.style.setProperty('--cgd', b && !again && !rmo() ? LAG + 'ms' : '0ms');   // the panel grows out of the bubble half way through its glide
    if(!again) open('ovCoach'); fit(); if(b) glide(b, true, from); pillSync();
    requestAnimationFrame(() => { const el = $('coachList'); el.scrollTop = c.end === false ? c.sy : el.scrollHeight; });   // back where you left off (bottom unless you had scrolled up)
  }
  // the bubble's glide: up = to the top right spot (from = a rect it starts from, e.g. the pill's face), else back to its resting spot.
  // The end state is set as its transform; the animation only carries it there with the spring.
  function glide(b, up, from){
    const r = b.getBoundingClientRect(), w = b.offsetWidth, bx = b.offsetLeft, by = b.offsetTop;
    b.getAnimations().forEach(a => a.cancel()); b._up = up;
    const to = up && spot ? { x: spot.x - bx, y: spot.y - by } : { x: 0, y: 0 };
    const f = from ? { x: from.left + from.width / 2 - w / 2 - bx, y: from.top + from.height / 2 - w / 2 - by, s: Math.min(1, from.width / w) } : { x: r.left - bx, y: r.top - by, s: 1 };
    b.style.transition = 'none'; b.style.transform = up ? tr(to.x, to.y) : '';
    if(rmo() || (Math.hypot(to.x - f.x, to.y - f.y) < 1 && f.s === 1)) return;
    b.animate([{ transform: tr(f.x, f.y, f.s) }, { transform: tr(to.x, to.y, 1) }], { duration: GLIDE, easing: SPRING });
  }
  function keep(){ micOff(); const c = cur && CH[cur]; if(c) c.draft = $('coachIn').value; }
  // ---- talk instead of typing (owner 2026-12-15): the mic in the box turns speech into text (Phone.listen); the words land in the box to check, then Send.
  // owner 2026-12-16: it keeps listening until you tap stop; only after 2 minutes with no new words does it turn itself off (with a short notice).
  // While it listens the box gets a theme-colour outline with a sound wave, and the coach (header robot or bubble) plays the Listening mood. ----
  let MIC = null;
  const MIC_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>';
  const micHost = () => cur && (HEAD(cur) ? document.querySelector('#ovCoach .chrobot') : $('cb-' + cur));
  function micUi(on){ const b = $('coachMic'); $('coachForm').classList.toggle('listen', on); b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', t(on ? 'coachMicStop' : 'coachMic')); AI.mood(micHost(), on ? 'listen' : ''); if(!on) ghost(null); }
  // owner 2026-12-16: spoken words fade in where they land instead of popping in. A text box can't animate single words, so while the mic listens
  // a copy of the text (.cghost) lies exactly over the box and the box's own letters are see-through; words that stay keep their place, only the
  // new or changed ones fade in (theme.css cwIn). It goes away when listening ends and the box shows its own text again.
  let GH = null;
  function ghost(fade){ const ta = $('coachIn');
    if(fade === null){ if(GH){ GH.remove(); GH = null; } ta.classList.remove('ghosted'); return; }
    if(!GH){ GH = document.createElement('div'); GH.className = 'cghost'; GH.setAttribute('aria-hidden', 'true'); const cs = getComputedStyle(ta);
      GH.style.font = cs.font; GH.style.letterSpacing = cs.letterSpacing; GH.style.padding = cs.padding; ta.after(GH); ta.classList.add('ghosted'); }
    GH.style.left = ta.offsetLeft + 'px'; GH.style.top = ta.offsetTop + 'px'; GH.style.width = ta.offsetWidth + 'px'; GH.style.height = ta.offsetHeight + 'px';
    const w = ta.value.match(/\s*\S+/g) || [], old = GH.children; let i = 0;   // each piece = a word with the spaces before it, so the copy wraps like the box
    while(i < old.length && i < w.length && old[i].textContent === w[i]) i++;
    while(old.length > i) old[old.length - 1].remove();
    for(; i < w.length; i++){ const sp = document.createElement('span'); sp.textContent = w[i]; if(fade) sp.className = 'cw'; GH.appendChild(sp); }
    GH.scrollTop = ta.scrollTop; }
  function micOff(){ if(!MIC) return; const m = MIC; MIC = null; m.stop(); micUi(false); }
  function micGo(){ if(MIC){ Phone.haptic(); micOff(); return; } if(!cur) return; Phone.haptic();
    const ta = $('coachIn'), base = ta.value.trim(), m = MIC = { stop: () => {} }; micUi(true); ghost(false);
    m.stop = Phone.listen(lang === 'el' ? 'el-GR' : 'en-US', txt => { if(MIC !== m) return; ta.value = (base ? base + ' ' : '') + txt.trim(); grow(); ta.scrollTop = ta.scrollHeight; ghost(true); },
      e => { if(MIC !== m) return; MIC = null; micUi(false); if(e === 'idle'){ toast(t('coachMicIdle'), undefined, undefined, 'mic-off'); return; }
        if(e && e !== 'no-speech' && e !== 'aborted') toast(t(/not-allowed|service-not-allowed/.test(e) ? 'coachMicDenied' : 'coachMicFail'), undefined, undefined, 'mic-off'); }); }
  // close() calls this whenever the chat window closes (Back, the phone's back, a tap outside, tapping the bubble, opening Settings…):
  // the panel shrinks into the bubble's corner (theme.css #ovCoach.closing) and the bubble glides home as it finishes:
  // owner, 22 Dec 2026 (replaces 0.7.11 #19): opened from the pill → back into the pill; moved by the finger → it stays a bubble
  function closed(){ if(!cur) return; const id = cur; keep(); cur = null; anc = null;
    const b = !HEAD(id) && $('cb-' + id); if(b){ b._home = false;
      if(!b.classList.contains('drag')) setTimeout(() => { if(b._home || !b.isConnected || b.classList.contains('drag')) return; if(b._pill) toPill(b, id); else glide(b, false); }, rmo() ? 0 : 100); }   // already under the finger: it stays with it
    pillSync(); AI.areaSync(); }   // Patch 05 (#2): a bubble that waited for its chat to close is re-checked against the page it is on
  // Back: shrink into the bubble
  function minimize(id){
    if(id && HEAD(id)) return;
    if(id && id !== cur){ chat(id); if(!CH[id].msgs.length) CH[id].msgs = [{ who: 'bot', text: firstMsg(id), first: true }]; bubble(id); pillSync(); return; }
    if(!cur) return; Phone.haptic(); close('ovCoach');
  }
  // ---- where the window sits ----
  // Rounded, a margin all round, at most 560 wide. A bubble's chat always hangs from the top right spot: the panel's top right corner sits under
  // the bubble's centre and it reaches down to the bottom margin. A header robot's chat hangs from that robot (on its side), as before.
  // The overlay already matches the visible screen above the keyboard (fit), so with the keyboard up the panel shrinks to stay fully in view,
  // and the bubble moves with its corner.
  let saP = null;   // a hidden probe that reads the phone's safe areas (notch / home bar)
  const safe = () => { if(!saP){ saP = document.createElement('div'); saP.setAttribute('aria-hidden', 'true');
    saP.style.cssText = 'position:fixed;left:0;top:0;width:env(safe-area-inset-bottom);height:calc(env(safe-area-inset-top) + var(--topgap,12px));visibility:hidden;pointer-events:none'; document.body.appendChild(saP); }
    return { t: saP.offsetHeight, b: saP.offsetWidth }; };
  const M = 12, WMAX = 560, HMIN = 320;
  function lay(){ const ov = $('ovCoach'), sh = ov && ov.querySelector('.sheet'); if(!sh || !cur) return;
    const W = ov.clientWidth, H = ov.clientHeight, sa = safe(), kb = ov.classList.contains('kb'), y0 = (kb ? 0 : sa.t) + M, y1 = H - (kb ? 0 : sa.b) - M, oy = ov.getBoundingClientRect().top;
    let w = Math.min(W - 2 * M, WMAX); const b = !HEAD(cur) && $('cb-' + cur); let x, top, side = 'r', ax = W - M - 34, ay = y0;
    if(b){ const bw = b.offsetWidth || 60; spot = { x: W - M - bw, y: oy + y0 }; ax = spot.x + bw / 2; ay = y0 + bw / 2;   // the fixed top right spot
      if(b._up && !b.getAnimations().length) b.style.transform = tr(spot.x - b.offsetLeft, spot.y - b.offsetTop); }   // the keyboard moved the corner: the bubble stays on it
    else if(anc && anc.isConnected && anc.getClientRects().length){ const r = anc.getBoundingClientRect(); ax = r.left + r.width / 2; ay = r.top + r.height / 2 - oy; side = ax < W / 2 ? 'l' : 'r'; }
    x = side === 'r' ? Math.min(W - M, ax + 34) - w : Math.max(M, ax - 34); x = Math.max(M, Math.min(W - M - w, x));
    top = Math.max(y0, Math.min(ay, y1 - HMIN));   // hang from the bubble (or the header robot), down to the bottom margin
    if(HEAD(cur)){ x = 0; top = 0; sh.style.left = '0px'; sh.style.top = '0px'; sh.style.width = W + 'px'; sh.style.height = H + 'px';   // full screen
      sh.style.setProperty('--sat', (kb ? 0 : sa.t) + 'px'); sh.style.setProperty('--sab', (kb ? 0 : sa.b) + 'px'); w = W; }
    else{ sh.style.left = x + 'px'; sh.style.top = top + 'px'; sh.style.width = w + 'px'; sh.style.height = (y1 - top) + 'px'; }
    sh.style.transformOrigin = `${(ax - x).toFixed(1)}px ${(ay - top).toFixed(1)}px`;   // grows from / shrinks into the bubble's centre
    sh.classList.toggle('al', side === 'l' && !HEAD(cur)); sh.classList.toggle('nb', !b); sh.classList.toggle('full', HEAD(cur)); }
  function bubble(id){
    let b = $('cb-' + id); if(b) return b; const k = kindOf(id);
    b = document.createElement('button'); b.type = 'button'; b.id = 'cb-' + id; b.className = 'aibub coachbub r' + k; b.dataset.coach = id;
    b.dataset.area = k === 'gym' ? 'gym' : 'food'; if(k !== 'gym') b.dataset.nolib = '1';   // Patch 05 (#2): Food Coach floats on Today only, never in the Food Library (ai.js areaSync)
      // shows only in its coach's area (ai.js areaSync)
    b.innerHTML = `<span class="rcore">${AI.robot(k, 40)}</span>`; b.setAttribute('aria-label', t('coachBubA', { n: title(id) }));
    document.body.appendChild(b);
    b.addEventListener('click', () => { if(b._dragged){ b._dragged = false; return; } Phone.haptic();
      if(cur === id) minimize(); else open_(id); });   // tap it again to put the chat away
    // no trash bin (change 18): drag it near its pill's spot and a ghost pill shows; let go there and it turns back into the pill
    AI.drag(b, null, 'coachBub_' + id, { lift: true, start: () => { b._pill = b._up = false; if(cur === id) close('ovCoach'); ghostStart(id); }, move: ghostMove, end: (p, s) => ghostEnd(b, p, s) }); AI.areaSync();
    return b;
  }
  // Fill My Macros thinking while this coach is already out as a bubble: the bubble glows and its robot does the thinking face (no second bubble)
  // owner 2026-12-15: the pill thinks too (thinking face, a light running round its edge, three dots)
  // owner 2026-12-15: the Gym Coach has no hat, so he is drawn a size up to look as big as the chef in the pill
  const pfaceBot = (id, on) => AI.robot(kindOf(id), kindOf(id) === 'gym' ? 37 : 30, !!on);
  function pthink(id, on){ const p = $('cp-' + id); if(p && p.classList.contains('cpthink') !== !!on){ p.classList.toggle('cpthink', !!on); p.querySelector('.cpface').innerHTML = pfaceBot(id, on); } }
  function think(id, on){ const b = $('cb-' + id); pthink(id, on);
    if(!b) return;
    b.innerHTML = (on ? '<span class="rglow"></span>' : '') + `<span class="rcore">${AI.robot(kindOf(id), 40, !!on)}</span>`; }
  function dismiss(id){
    const c = CH[id], shared = !!cfg(id).share;   // a shared conversation is not ended by closing one door (the live workout ending): only that door's bubble goes
    if(!shared && c && c.ctl) c.ctl.abort(); delete CH[id];
    const p = cfg(id).persist; if(p && !shared) try{ p.save(id, null); }catch(e){}
    const b = $('cb-' + id); if(b) b.remove();
    if(cur === id){ cur = null; close('ovCoach'); }
    pillSync();
  }

  // ---- drag the bubble back into its pill (Refinements, change 18) ----
  // While the bubble is dragged on the page where its pill lives, a quiet ghost pill (the frosted look of change 12) marks the pill's spot: it fades
  // in when the bubble comes within reach (and the main button slides aside to make room, by a transform) and out when it moves away.
  // Let go close to it: the bubble springs into the pill's face and fades as the pill fades back in, exactly as before it was pressed.
  // The chat itself is kept: tapping the pill again carries on where you left off. Let go anywhere else: the bubble stays where it was dropped.
  // Layout is read once when the drag starts; while moving only transform / opacity / a class change.
  const REACH = 140, SNAP = 40;   // px from the ghost's edge: it shows / you can let go there (and anywhere in the drop rectangle, g.z)
  let gh = null;
  function ghostAt(id){ const p = $('cp-' + id), f = $('fab'), pl = PILLS.find(x => x[0] === id);
    return p && f && pl && !f.classList.contains('hide') && [].concat(pl[1]).includes(f.dataset.action) && f.getClientRects().length ? { p, f } : null; }
  // Patch 05 (#1, #3): where the main button rests, ignoring the translate that sinks it behind the collapsed bar (offsetTop / offsetLeft ignore transforms and translate)
  const rest = f => ({ left: f.offsetLeft, top: f.offsetTop, w: f.offsetWidth, h: f.offsetHeight });
  const sunk = () => document.body.classList.contains('pillsunk');
  // the ghost's spot: where pillPlace() will put the pill (the main button and the pill sit centred together), measured from the current layout and safe area
  function ghostGeo(g){ const f = g.f, el = g.g, cs = getComputedStyle(f), L = parseFloat(cs.left) || 0, R = parseFloat(cs.right) || 0, W = document.documentElement.clientWidth, pw = el.offsetWidth, ph = el.offsetHeight, fr = rest(f);
    const right = (L + W - (R + pw + 10)) / 2 + f.offsetWidth / 2, x = right + 10, y = fr.top + (fr.h - ph) / 2;
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.zIndex = cs.zIndex; g.r = { x, y, w: pw, h: ph }; g.fdx = right - (fr.left + fr.w);
    // item 21 (owner, 8 Dec 2026): the drop area is the whole rectangle from the pill next to it (the main button, where it rests or slid aside)
    // to the ghost's right edge, and from the top of that row down to the bottom of the screen (the pills and the nav bar): let go anywhere in it
    g.z = { x0: Math.min(fr.left, fr.left + g.fdx, x) - 8, x1: x + pw + 8, y0: Math.min(fr.top, y) - 8, y1: window.innerHeight + 40 }; }
  function ghostStart(id){ ghostDrop(); const at = ghostAt(id); if(!at) return; const { p, f } = at;
    const g = document.createElement('div'); g.className = 'coachpill cghost'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = p.innerHTML; g.querySelector('.cpl').textContent = title(id);
    document.body.appendChild(g);
    gh = { id, g, f, r: null, fdx: 0, on: false, hot: false, sunk: sunk() }; ghostGeo(gh);
    // Patch 05 (#3): with the bar collapsed the pill's slot is empty and hidden, so its outline shows from the first moment of the drag (a thin outline above the bar)
    if(gh.sunk){ g.classList.add('sunk', 'on'); gh.on = true; } }
  function ghostMove(cx, cy){ if(!gh) return; const r = gh.r;   // cx / cy: the bubble's centre
    const z = gh.z, inZ = z && cx >= z.x0 && cx <= z.x1 && cy >= z.y0 && cy <= z.y1, d = Math.hypot(Math.max(r.x - cx, 0, cx - r.x - r.w), Math.max(r.y - cy, 0, cy - r.y - r.h)), on = d < REACH || inZ, hot = d < SNAP || inZ;
    if(on !== gh.on && !gh.sunk){ gh.on = on; gh.g.classList.toggle('on', on); gh.f.style.transform = on ? `translate3d(${gh.fdx.toFixed(1)}px,0,0)` : ''; }
    if(hot !== gh.hot){ gh.hot = hot; gh.g.classList.toggle('hot', hot); if(hot) Phone.haptic(); } }
  function ghostDrop(){ if(!gh) return; const g = gh; gh = null; g.f.style.transform = ''; g.g.classList.remove('on', 'hot'); setTimeout(() => g.g.remove(), 250); }
  function ghostEnd(b, p, s){ if(!gh) return false; if(!gh.hot || !s){ ghostDrop(); return false; }
    const g = gh; gh = null; Phone.haptic(); toPill(b, g.id, p, s, g); return true; }
  // the bubble turns back into its pill: dropped on the pill's spot (p = its offset, s = the drag, g = the ghost), or its chat, opened from the pill, was closed.
  // The pill isn't on this page (the chat led somewhere else): the bubble just fades out, the pill waits on its own page
  function toPill(b, id, p, s, g){
    if(!p){ const r = b.getBoundingClientRect(); p = { x: r.left - b.offsetLeft, y: r.top - b.offsetTop }; b.getAnimations().forEach(a => a.cancel()); }
    b.id = ''; b.classList.add('gone'); b._home = true;   // no longer this coach's bubble: has() is false, so the pill comes back
    const f = $('fab'), pill = $('cp-' + id), at = ghostAt(id), fin = () => b.remove();
    const fade = () => b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: rmo() ? 120 : 200, fill: 'forwards' }).finished.then(fin, fin);
    if(!at){ fade(); pillSync(); return; }
    // after a drop the main button already sits where the pill needs it (by its transform), so the layout change underneath is invisible
    // Patch 05 (#1): docked with the bar collapsed: the pill row comes up in the same step (the pill and the main button land in their slot at once, no transition,
    // so the bubble springs into the pill's real face above the bar, never into the sunk one behind it)
    const was = sunk(); if(was){ [pill, f].forEach(e => { e.style.transition = 'none'; }); document.body.classList.remove('pillsunk'); }
    noRise = true; pillPlace(); noRise = false;
    if(g){ f.style.transition = 'none'; f.style.transform = ''; f.offsetWidth; f.style.transition = ''; g.g.remove(); }
    if(was) requestAnimationFrame(() => { [pill, f].forEach(e => { e.style.transition = ''; }); });
    const fc = pill.querySelector('.cpface').getBoundingClientRect(), w = b.offsetWidth;
    pill.animate([{ opacity: 0 }, { opacity: 1 }], { duration: rmo() ? 120 : 220, delay: rmo() ? 0 : 90, easing: 'ease-out', fill: 'backwards' });
    if(rmo()){ fade(); return; }
    const to = { x: fc.left + fc.width / 2 - w / 2 - b.offsetLeft, y: fc.top + fc.height / 2 - w / 2 - b.offsetTop, s: fc.width / w };
    springTo(b, { x: p.x, y: p.y }, to, { x: s ? s.vx : 0, y: s ? s.vy : 0 }, { k: 320, damp: .9, fill: 'forwards', op: [1, 0] }).finished.then(fin, fin); }

  // ---- the coach pills beside the main button (Food Coach next to Log Food, Gym Coach next to Create a Workout) ----
  // the pills show the robot's face instead of the AI badge: a robot face means a chat, the AI badge means a one-tap AI action
  const PILLS = [['chef', 'today'], ['gym', ['gym', 'gymlib']]];   // [chat id, the main button's data-action(s) it sits beside]; owner (2026-11-30): the Gym Coach pill also sits on the Gym Buddy home page
  function pills(){ PILLS.forEach(([id]) => { if($('cp-' + id)) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'cp-' + id; b.className = 'coachpill hide'; b.dataset.coachPill = id;
    b.innerHTML = `<span class="cpface" aria-hidden="true">${pfaceBot(id)}</span><span class="cpl"></span><span class="cpdots" aria-hidden="true"><i></i><i></i><i></i></span>`;
    b.addEventListener('click', () => { Phone.haptic(); open_(id, null, b.querySelector('.cpface').getBoundingClientRect()); }); document.body.appendChild(b); }); }   // the pill turns into the bubble: it starts from the pill's face
  let pq = 0, noRise = false; const pillSync = () => { cancelAnimationFrame(pq); pq = requestAnimationFrame(pillPlace); };
  // 0.7.9.1: when the pill comes back or steps aside, it rises like on a tab switch (ui.js pillsIn) and
  // the main button slides over by a transform (FLIP: measured before and after, then animated back from the old spot), never by layout
  function pillPlace(){
    const f = $('fab'); if(!f) return; let shown = null;
    const was = PILLS.map(([id]) => $('cp-' + id)).find(b => b && !b.classList.contains('hide')) || null;
    const anim = !rmo() && !document.body.classList.contains('pillswap') && !f.classList.contains('hide') && f.getClientRects().length > 0, f0 = anim ? f.getBoundingClientRect().left : 0;
    PILLS.forEach(([id, act]) => { const b = $('cp-' + id); if(!b) return;
      const on = !f.classList.contains('hide') && [].concat(act).includes(f.dataset.action) && cur !== id && !has(id);   // while its bubble is out, the pill steps aside
      b.classList.toggle('hide', !on); if(on){ shown = b; b.querySelector('.cpl').textContent = title(id); pthink(id, !!(CH[id] && CH[id].busy)); } });   // still answering after it went back into the pill: the pill thinks
    document.body.classList.remove('has-coachpill');
    const slide = () => { if(!anim || shown === was) return; const dx = f0 - f.getBoundingClientRect().left;
      if(Math.abs(dx) > .5) f.animate([{ transform: `translate3d(${dx}px,0,0)` }, { transform: 'translate3d(0,0,0)' }], { duration: PILL_IN, easing: PILL_EASE }); };
    if(!shown){ document.body.classList.remove('pairtight'); slide(); return; }
    // Patch 01 (#57): the main button and the coach pill together are never wider than the bottom bar. Too wide: first the main button's side padding tightens;
    // still too wide (long Greek names, the smallest phones): the pill shows only the robot face (its name stays for screen readers). Nothing is scaled down.
    { const rail = $('rail'), room = rail ? rail.offsetWidth : 0, need = () => f.offsetWidth + 10 + shown.offsetWidth;
      document.body.classList.remove('pairtight'); PILLS.forEach(([id]) => { const x = $('cp-' + id); if(x) x.classList.remove('cpmini'); });
      if(room && need() > room) document.body.classList.add('pairtight');
      if(room && need() > room) shown.classList.add('cpmini');
      shown.title = shown.classList.contains('cpmini') ? title(shown.dataset.coachPill) : ''; }
    // the main button and the pill sit centred together: the button's right edge moves in by the pill's width
    const cs = getComputedStyle(f), L = parseFloat(cs.left) || 0, R = parseFloat(cs.right) || 0, W = document.documentElement.clientWidth, cpr = R + shown.offsetWidth + 10;
    document.body.style.setProperty('--cpr', cpr + 'px'); document.body.classList.add('has-coachpill');
    const fr = f.getBoundingClientRect(), right = (L + W - cpr) / 2 + f.offsetWidth / 2;
    shown.style.left = (right + 10) + 'px'; shown.style.top = (rest(f).top + (f.offsetHeight - shown.offsetHeight) / 2) + 'px'; shown.style.zIndex = cs.zIndex;
    if(anim && shown !== was && !noRise) pillsIn([shown]);   // the pill rises into place (not when a bubble is landing in it: it fades in under the bubble, ghostEnd)
    slide();
  }

  // ---- wiring (called once from wire/08) ----
  // Coaches 3.0 B6: the right time — a check-in waits and it is about the hour this person usually eats / trains → a quiet dot on the
  // coach's pill (and bubble), once a day; no sound, no phone notification, nothing sent anywhere
  const NUD = {};
  function nudge(){ if(typeof AthleteCheckins === 'undefined' || !AthleteCheckins.due || document.visibilityState === 'hidden') return; const d = todayKey();
    PILLS.forEach(([id]) => { if(NUD[id] === d || cur === id || !cfg(id).send || (CH[id] && CH[id].msgs.some(m => m.ci))) return;
      let due = false, al = false; try{ const k = kindOf(id) === 'gym' ? 'gym' : 'food'; due = AthleteCheckins.due(k); al = due && !!(AthleteCheckins.next(k) || {}).alert; }catch(e){} if(!due) return;
      NUD[id] = d; [$('cp-' + id), $('cb-' + id)].forEach(e => { if(e){ e.classList.add('new'); e.classList.toggle('alert', al); } }); }); }   // owner 8 Dec 2026: an important one (odd jump) shows "!"
  function init(){
    setInterval(nudge, 5 * 60e3); document.addEventListener('visibilitychange', nudge); setTimeout(nudge, 3000);
    if(typeof AthleteEvents !== 'undefined') AthleteEvents.on('*', ev => { if(ev.type === 'workout.completed' || ev.type === 'nutrition.meal_logged') setTimeout(nudge, 1500); });   // C2: a comment on what just happened
    pills(); const mo = new MutationObserver(pillSync);
    mo.observe($('fab'), { attributes: true, attributeFilter: ['class', 'data-action'], childList: true, characterData: true, subtree: true });
    addEventListener('resize', () => { pillSync(); if(gh){ ghostGeo(gh); } }); addEventListener('hashchange', () => { pillSync(); ghostDrop(); });   // Patch 05: rotating mid-drag re-measures the slot; a route change ends the target
    pillSync(); setTimeout(pillSync, 300);   // first open: place the pill now and again once fonts and the main button have settled (pillsBoot in ui.js waits for this)
    $('coachBack').innerHTML = BACK_SVG;
    $('coachT').addEventListener('click', calendar);
    $('coachToday').addEventListener('click', () => { Phone.haptic(); view(null); });
    $('coachChips').addEventListener('click', e => { const b = e.target.closest('[data-cst]'); if(!b || !cur) return; Phone.haptic(); send({ text: b.dataset.cst, img: null, chart: b.dataset.cg || null }); });
    copyWire();
    // a scroll of your own frees the view (the question stops being held at the top)
    ['wheel', 'touchmove'].forEach(n => $('coachList').addEventListener(n, unpin, { passive: true }));
    $('coachList').addEventListener('keydown', e => { if(/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key)) unpin(); });
    $('coachBack').addEventListener('click', () => minimize());
    $('coachForm').addEventListener('submit', e => { e.preventDefault(); send(); });
    $('coachMic').classList.toggle('hide', !Phone.canListen()); $('coachMic').innerHTML = MIC_SVG; $('coachMic').setAttribute('aria-label', t('coachMic')); $('coachMic').addEventListener('click', micGo);
    $('coachIn').addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer: coarse)').matches){ e.preventDefault(); send(); } });
    $('coachIn').addEventListener('input', () => { grow(); if(GH) ghost(false); });   // typed while the mic listens: the copy follows without fading
    $('coachList').addEventListener('scroll', e => { const l = e.target, c = cur && CH[cur]; if(!c || !$('ovCoach').classList.contains('open')) return; c.sy = l.scrollTop; c.end = l.scrollHeight - l.scrollTop - l.clientHeight < 80; }, { passive: true });   // remembered for the next open
    soreWire();
    pickWire();
    $('coachFile').addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; if(!f || !cur) return; const c = CH[cur];
      try{ const d = await shrink(f, 1600, .85); c.imgs = (c.imgs || []).concat(d).slice(-PHOTOS); preview(); $('coachIn').focus({ preventScroll: true }); }catch(x){ toast(t('coachFail', { e: x.message }), undefined, undefined, 'warning'); } });
    $('coachPrev').addEventListener('click', e => { if(!cur) return; const c = CH[cur], p = $('coachPrev');
      if(!p.classList.contains('open')){ if(e.target.closest('.fc')){ Phone.haptic(); p.classList.add('open'); p.setAttribute('aria-expanded', 'true'); } return; }   // the hand spreads out first
      const x = e.target.closest('[data-cpx]'); if(x){ Phone.haptic(); (c.imgs || []).splice(+x.dataset.cpx, 1); preview(); return; }
      if(e.target.closest('[data-cpadd]')){ pickPhoto(); return; }
      p.classList.remove('open'); p.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('pointerdown', e => { const p = $('coachPrev'); if(p.classList.contains('open') && !e.target.closest('#coachPrev')) p.classList.remove('open'); }, true);   // a tap elsewhere gathers them back
    chartTouch($('coachList'), (svg, q) => { const cd = cardOf(svg); if(cd) cd.pt = q; });   // the touched point goes with Ask About This and Open
    $('coachList').addEventListener('click', e => {
      const more = e.target.closest('[data-more]'); if(more && cur){ Phone.haptic(); const l = $('coachList'), h0 = l.scrollHeight, y0 = l.scrollTop; CH[cur].showAll = true; draw(); l.scrollTop = y0 + (l.scrollHeight - h0); return; }   // earlier messages come in above, what you were reading stays where it is
      const sc = e.target.closest('[data-cst]'); if(sc && cur){ Phone.haptic(); $('coachIn').value = sc.dataset.cst; send(); return; }
      // buttons inside a card: the app's own windows (the form demo, the exercise info), opened over the chat
      const cx = e.target.closest('[data-cxdemo],[data-cxinfo],[data-cxprog],[data-cxmus],[data-cxgo],[data-cxper],[data-cxask]'); if(cx){ Phone.haptic(); const D = cx.dataset; try{ if(D.cxprog) openExProg(D.cxprog); else if(D.cxmus) openSbm(D.cxmus); else if(D.cxper != null || D.cxask != null) cardTap(cx); else if(D.cxgo) cardGo(D.cxgo, cardOf(cx)); else if(cx.dataset.cxdemo && typeof openDemo === 'function') openDemo(cx.dataset.cxdemo); else if(cx.dataset.cxinfo && typeof openExInfo === 'function') openExInfo(cx.dataset.cxinfo); }catch(err){ console.warn('coach card', err); } return; }
      const kw = e.target.closest('[data-kw]'); if(kw && cur){ Phone.haptic(); kwAsk(kw.dataset.kw, kw.textContent); return; }
      const rt = e.target.closest('[data-retry]'); if(rt && cur){ Phone.haptic(); retry(rt.dataset.retry); return; }
      if(e.target.closest('[data-aisetup]')){ Phone.haptic(); if(typeof aiSetup === 'function') aiSetup(); return; }
      const el = e.target.closest('[data-cid]'); if(!el || !cur) return; const c = CH[cur];
      const card = c.msgs.flatMap(m => m.cards || []).find(x => x.cid === el.dataset.cid); if(!card) return;
      const wy = e.target.closest('.actwhy > summary'); if(wy){ Phone.haptic(); card.whyOpen = !wy.parentNode.open; return; }   // C4: "Why?" (the details element opens itself)
      const id = cur;
      if(e.target.closest('[data-cundo]')){ const u = card.undo; card.done = ''; card.undo = null; draw(); if(u) u(); if(typeof Supervisor !== 'undefined') Supervisor.decide(cur, 'undo', 0, card.kind, card.ref); keepMsgs(id); return; }
      const a = e.target.closest('[data-ca]'); if(!a || a.disabled) return; const act = (card.actions || [])[+a.dataset.ca]; if(!act || !act.run || (act.off && act.off())) return;   // Food Coach 2.0: an action that is off does nothing
      Phone.haptic(); if(typeof Supervisor !== 'undefined') Supervisor.decide(cur, act.primary ? 'apply' : act.pill ? 'dismiss' : 'other', +a.dataset.ca, card.kind, card.ref);   // decision ledger (no text)
      Promise.resolve(act.run(card, api(c))).catch(err => api(c).say(AI.friendly(err))).finally(() => keepMsgs(id));
    });
    if(window.visualViewport){
      visualViewport.addEventListener('resize', () => { if(!$('ovCoach').classList.contains('open')) return; fit(); const l = $('coachList'); l.scrollTop = l.scrollHeight; });
      addEventListener('resize', () => { if($('ovCoach').classList.contains('open')) fit(); });
      visualViewport.addEventListener('scroll', () => { if($('ovCoach').classList.contains('open')) fit(); });
    }
  }

  // a local message (no AI): text and/or cards from the coach, e.g. a quiet hint found by plain rules
  // o.tone ('recover' red · 'progress' green · 'plain' grey): a coloured tip box (the Gym Coach's set tips)
  function post(id, text, cards, o){ const c = chat(id);
    if(!c.msgs.length){ const p = cfg(id).persist; try{ const m = p && p.load(id, api(c)); if(Array.isArray(m) && m.length) c.msgs = m; }catch(e){} if(!c.msgs.length) c.msgs = [{ who: 'bot', text: firstMsg(id), first: true }]; }
    if(text) c.msgs.push({ who: 'bot', text: String(text), ...(o && /^(recover|progress|plain)$/.test(o.tone || '') ? { tone: o.tone } : {}) });
    if(cards && cards.length) c.msgs.push({ who: 'bot', cards: cards.map(x => ({ ...x, cid: uid() })), ...(o && o.fuel ? { fuel: o.fuel } : {}) });   // Carb and Protein Timing card (Fuel.chatMsg rebuilds it after a restart)
    if(cur === id) draw(); keepMsgs(id); }
  // a photo from the scanner (js/scan.js): the chat opens and the photo is sent; if the coach is still answering it waits above the box
  function photo(id, img, text){ open_(id); const c = chat(id); if(cur !== id) return; c.imgs = [img]; $('coachIn').value = text || ''; preview(); if(!c.busy) send(); }
  return { setup(id, o){ CFG[id] = { ...(CFG[id] || {}), ...(o || {}) }; }, open: open_, minimize, think, dismiss, has, closed, init, pillSync, post, photo, ciMsg, nudge, isOpen: () => !!cur };
})();
