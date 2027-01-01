// AI in one place: which models, the key, the call, the daily use counter, and the robot bubble that lets you keep using the app.
// Food Track · Gym Buddy — the request itself is built and sent by the provider layer (platform/ai-provider.js); today that is Gemini with the user's own key.
// Callers use gemini(prompt, imageB64, onTry, signal, { quiet, best, search }) and get the parsed JSON back (or an error with .cancelled).
// best: the strongest model the key allows first (Pro before Flash; receipts). search: Gemini looks things up with Google Search (web lookups, Check My Foods).

const AI = (() => {
  const key = () => settings.geminiKey || '';

  // the one call: builds a normalized request and hands it to the provider layer (ai-provider.js), which owns models, tries, retries and errors.
  // opts.best → the 'advanced' tier (strongest model first); opts.search → web look-ups; opts.task → a short label for Settings › AI › Usage
  async function call(prompt, imageB64, onTry, outer, opts){
    opts = opts || {};
    const res = await AIProvider.run({ prompt, images: [].concat(imageB64 || []), json: true, search: !!opts.search, tier: opts.best ? 'advanced' : 'default', task: opts.task, retries: opts.retries, model: opts.model, ctx: opts.ctx,
      deadlineMs: opts.deadlineMs, timeoutMs: opts.timeoutMs, maxModels: opts.maxModels, dedupeKey: opts.dedupeKey, maxTokens: opts.maxTokens, prose: !!opts.prose, cacheFrom: opts.cacheFrom, cacheMap: opts.cacheMap, effort: opts.effort,
      talk: !!opts.talk, turns: opts.turns || null, onText: typeof opts.onText === 'function' ? opts.onText : null },   // Coaches 4.0: talk-first answers, the chat as real turns, words as they are written   // Food Coach 2.0: a chat sets its own time budget
      { onTry, outer });
    return res.json;
  }

  // daily use counter (a gentle warning past 100)
  function count(){ const d = todayKey(); if(!ui.ai || ui.ai.d !== d) ui.ai = { d, n: 0 }; ui.ai.n++; saveUI();
    const n = ui.ai.n; if(n === 100 || (n > 100 && n % 25 === 0)) setTimeout(() => toast(t('aiMany', { n }), undefined, undefined, 'usage'), 400); }

  // 0.7.1 robot bubble: the window that asked closes while the AI works; tap the bubble when it's ready to bring it back with the answer.
  // Chef robot = food jobs, the same robot with a lime sweatband = gym jobs (opts.robot, else Gym Buddy pages). Drawings from the "Robots and anatomy" canvas (v2).
  const B = { jobs: 0, was: [], pending: [], closed: [], ctls: [], defer: false, show: [], robot: 'chef', area: 'food' };
  // 0.7.9.2 each robot bubble belongs to one area of the app and only shows there: Food (Today + Food tabs), Gym, Kitchen, Profile.
  // A coach bubble's area is its coach's (Food Coach → Food, Gym Coach → Gym, coach.js); the AI-job bubble's is where the job started
  // (the Kitchen clerk in Kitchen). Switching to another area fades it away (.away, opacity only; it stays where it is), coming back fades
  // it in (.back). A bubble put in the trash or closed is removed as before, so it stays gone.
  const AREA = { today: 'food', food: 'food', gym: 'gym', fridge: 'kitchen', profile: 'profile' };
  const areaNow = () => { const h = location.hash.slice(1) || 'today'; if(h === 'fridge' || h === 'groc') return 'kitchen';   // Inventory / Groceries keep their own area inside the Food Library
    return AREA[typeof tabOf === 'function' ? tabOf(h) : 'today'] || 'food'; };
  // Patch 05 (#2): the Food Coach bubble (data-nolib) is also hidden on every Food Library page; its chat and spot stay, it fades back on Today. A bubble whose chat is open (_home) stays.
  const inLib = () => { const h = location.hash.slice(1) || 'today'; return typeof tabOf === 'function' && tabOf(h) === 'food'; };
  function areaSync(){ const a = areaNow(), lib = inLib();
    document.querySelectorAll('.aibub[data-area]').forEach(b => { const away = b.dataset.area !== a || (!!b.dataset.nolib && lib && !b._home); if(away === b.classList.contains('away')) return;
      b.classList.toggle('away', away); b.classList.toggle('back', !away); }); }
  addEventListener('hashchange', areaSync);
  // owner 2026-12-15 (Glass Visor): premium robots. A dark glass visor holds glowing eyes in the theme colour (--t-accent-hi, the bright shade, so they
  // shine in Light mode too); the sweatband, antenna ball and hat trim use --t-accent. The Gym Coach's band is drawn OVER the visor (rGymOver, after the face).
  // Moods (rMood*) are extra faces each robot carries hidden; CSS shows one when its host asks (theme.css "coach moods").
  const ROBOT_DEFS = '<linearGradient id="rEarG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7f8fa"/><stop offset=".55" stop-color="#c9ced4"/><stop offset="1" stop-color="#8d949c"/></linearGradient><linearGradient id="rShellG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef0f3"/><stop offset="1" stop-color="#c8ced5"/></linearGradient><radialGradient id="rShellHi" cx=".32" cy=".18" r=".7"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient><linearGradient id="rHatG" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1f3f6"/><stop offset="1" stop-color="#d6dbe1"/></linearGradient><linearGradient id="rBandShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".5"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".28"/></linearGradient><radialGradient id="rAntShade" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".35"/></radialGradient><linearGradient id="rDropG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d6ff"/><stop offset="1" stop-color="#2f7fd6"/></linearGradient><linearGradient id="rVisorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f36"/><stop offset=".6" stop-color="#101317"/><stop offset="1" stop-color="#050608"/></linearGradient><clipPath id="rHeadClip"><rect x="18" y="62" width="84" height="72" rx="30"/></clipPath><g id="rEars"><rect x="9" y="84" width="11" height="22" rx="5" fill="url(#rEarG)" stroke="#0f1113" stroke-width="2.6"/><rect x="100" y="84" width="11" height="22" rx="5" fill="url(#rEarG)" stroke="#0f1113" stroke-width="2.6"/><rect x="12" y="88" width="2.6" height="12" rx="1.3" fill="#ffffff" opacity=".8"/><rect x="103" y="88" width="2.6" height="12" rx="1.3" fill="#ffffff" opacity=".8"/></g><g id="rShell"><rect x="18" y="62" width="84" height="72" rx="30" fill="url(#rShellG)"/><g clip-path="url(#rHeadClip)"><rect x="18" y="62" width="84" height="72" fill="url(#rShellHi)"/><ellipse cx="60" cy="140" rx="46" ry="14" fill="#0f1113" opacity=".07"/></g></g><rect id="rOutline" x="18" y="62" width="84" height="72" rx="30" fill="none" stroke="#0f1113" stroke-width="2.6"/><g id="rVisorChef"><rect x="26" y="84" width="68" height="38" rx="19" fill="url(#rVisorG)" stroke="#0f1113" stroke-width="2.6"/><path d="M35 89.5 Q60 84.5 85 89.5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".22"/></g><g id="rVisorGym"><rect x="26" y="78" width="68" height="44" rx="19" fill="url(#rVisorG)" stroke="#0f1113" stroke-width="2.6"/><path d="M35 93.5 Q60 88.5 85 93.5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".22"/></g><g id="rHat"><path d="M31 51 C15 50 10 30 24 23 C21 6 41 -4 54 6 C61 -5 81 -4 86 8 C101 4 112 22 101 35 C108 44 100 53 89 51 Z" fill="url(#rHatG)" stroke="#0f1113" stroke-width="2.6" stroke-linejoin="round"/><path d="M44 30 Q47 38 45 46 M60 24 Q62 34 60 46 M76 30 Q73 38 75 46" fill="none" stroke="#0f1113" stroke-width="2" stroke-linecap="round" opacity=".14"/><ellipse cx="38" cy="17" rx="9" ry="4.5" transform="rotate(-25 38 17)" fill="#ffffff"/><ellipse cx="70" cy="8" rx="6" ry="3" transform="rotate(-10 70 8)" fill="#ffffff" opacity=".9"/><rect x="29" y="45" width="62" height="21" rx="5" fill="url(#rHatG)" stroke="#0f1113" stroke-width="2.6"/><path d="M39.5 49 V58 M49.5 49 V58 M60 49 V58 M70.5 49 V58 M80.5 49 V58" stroke="#0f1113" stroke-width="1.6" stroke-linecap="round" opacity=".18"/><rect x="31.5" y="60" width="57" height="2.6" rx="1.3" fill="#c6f432" style="fill:var(--t-accent,#c6f432)"/><rect x="31.5" y="60" width="57" height="2.6" rx="1.3" fill="none" stroke="#0f1113" stroke-width=".8" opacity=".35"/></g><g id="rAnt"><line x1="60" y1="62" x2="60" y2="45" stroke="#0f1113" stroke-width="2.6" stroke-linecap="round"/><circle class="rant" cx="60" cy="39" r="6.5" fill="#c6f432" style="fill:var(--t-accent,#c6f432)"/><circle cx="60" cy="39" r="6.5" fill="url(#rAntShade)" stroke="#0f1113" stroke-width="2.6"/><circle cx="57.6" cy="36.6" r="1.8" fill="#ffffff" opacity=".9"/></g><g id="rBand"><g clip-path="url(#rHeadClip)"><rect class="rband" x="10" y="71" width="100" height="15" fill="#c6f432" style="fill:var(--t-accent,#c6f432)"/><rect x="10" y="71" width="100" height="15" fill="url(#rBandShade)"/><path d="M14 72 V85 M18 72 V85 M22 72 V85 M26 72 V85 M30 72 V85 M34 72 V85 M38 72 V85 M42 72 V85 M46 72 V85 M50 72 V85 M54 72 V85 M58 72 V85 M62 72 V85 M66 72 V85 M70 72 V85 M74 72 V85 M78 72 V85 M82 72 V85 M86 72 V85 M90 72 V85 M94 72 V85 M98 72 V85 M102 72 V85 M106 72 V85" stroke="#0f1113" stroke-width="1" opacity=".13"/><line x1="10" y1="71" x2="110" y2="71" stroke="#0f1113" stroke-width="2.4"/><line x1="10" y1="86" x2="110" y2="86" stroke="#0f1113" stroke-width="2.4"/><rect x="79" y="75" width="15" height="7.5" rx="2" fill="#0f1113" opacity=".88"/><path d="M82.5 78.75 H90.5" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/></g></g><path id="rDrop" d="M24 88.6 C27.6 92.6 27.6 95.8 24 97.8 C20.4 95.8 20.4 92.6 24 88.6 Z" fill="url(#rDropG)" stroke="#0f1113" stroke-width="1.6" stroke-linejoin="round"/><g id="rChefBase"><use href="#rEars"/><use href="#rShell"/><use href="#rOutline"/></g><g id="rGymBase"><use href="#rAnt"/><use href="#rEars"/><use href="#rShell"/><use href="#rVisorGym"/></g><g id="rGymOver"><use href="#rBand"/><use href="#rOutline"/></g><g id="rTourBase"><use href="#rAnt"/><use href="#rEars"/><use href="#rShell"/><use href="#rOutline"/><use href="#rVisorChef"/></g><g id="rClerkBase"><line x1="60" y1="46" x2="60" y2="30" stroke="#0f1113" stroke-width="2.6" stroke-linecap="round"/><circle cx="60" cy="24" r="6.5" fill="#c6f432" style="fill:var(--t-accent,#c6f432)"/><circle cx="60" cy="24" r="6.5" fill="url(#rAntShade)" stroke="#0f1113" stroke-width="2.6"/><use href="#rEars"/><use href="#rShell"/><use href="#rOutline"/><path d="M26 71 L31 49 Q60 38 89 49 L94 71 Z" fill="#ffffff" fill-opacity=".35" stroke="#0f1113" stroke-width="2.6" stroke-linejoin="round"/><path d="M60 42 V63" stroke="#0f1113" stroke-width="2" stroke-linecap="round" opacity=".3"/><rect x="22" y="62" width="76" height="12" rx="4" fill="#59d38c" fill-opacity=".9" stroke="#0f1113" stroke-width="2.6"/><use href="#rVisorChef"/><g transform="rotate(6 30 128)"><rect x="16" y="119" width="28" height="17" rx="4.5" fill="#ffffff" stroke="#0f1113" stroke-width="2.6"/><rect x="20.5" y="123.5" width="12" height="3" rx="1.5" fill="#0f1113" opacity=".55"/><rect x="20.5" y="129" width="19" height="3.5" rx="1.75" fill="#c6f432"/></g></g><g id="rFaceIdle"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><rect x="38.5" y="93" width="11" height="14" rx="5.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><rect x="70.5" y="93" width="11" height="14" rx="5.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><path d="M54.5 113 Q60 116.5 65.5 113" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g><g id="rFaceX"><path d="M38 94 L50 106 M50 94 L38 106 M70 94 L82 106 M82 94 L70 106" stroke="#ff5d5d" stroke-width="4.4" stroke-linecap="round"/><path d="M54 116.5 Q60 112.5 66 116.5" fill="none" stroke="#ff5d5d" stroke-width="2.6" stroke-linecap="round"/></g><g id="rMoodWarn"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:#ffb020" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:#ffb020" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:#ffb020" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:#ffb020" opacity="0.160"/><path d="M38.5 99 L49.5 96 L49.5 106 Q49.5 107 48.5 107 L39.5 107 Q38.5 107 38.5 106 Z" fill="#ffb020" stroke="#ffb020" stroke-width="2" stroke-linejoin="round"/><path d="M81.5 99 L70.5 96 L70.5 106 Q70.5 107 71.5 107 L80.5 107 Q81.5 107 81.5 106 Z" fill="#ffb020" stroke="#ffb020" stroke-width="2" stroke-linejoin="round"/><path d="M53 115 Q56.5 112 60 115 Q63.5 118 67 115" fill="none" stroke="#ffb020" stroke-width="2.4" stroke-linecap="round"/></g><g id="rMoodHappy"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><path d="M38 103 Q44 93 50 103 M70 103 Q76 93 82 103" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="4.2" stroke-linecap="round"/><path d="M53.5 110.5 Q60 119 66.5 110.5 Z" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/></g><g id="rMoodWork"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><path d="M38.5 96 L49.5 99 L49.5 105 Q49.5 107 47.5 107 L40.5 107 Q38.5 107 38.5 105 Z M81.5 96 L70.5 99 L70.5 105 Q70.5 107 72.5 107 L79.5 107 Q81.5 107 81.5 105 Z" fill="#c6f432" stroke="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432));stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="2" stroke-linejoin="round"/><ellipse class="rpant" cx="60" cy="114.5" rx="3.6" ry="3.2" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/></g><g id="rMoodHello"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><path d="M38 102 Q44 95 50 102" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="4" stroke-linecap="round"/><rect x="70.5" y="93" width="11" height="14" rx="5.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><path d="M53.5 110.5 Q60 119 66.5 110.5 Z" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/></g><g id="rMoodStar"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.182"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.224"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.182"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.224"/><path class="rstar" d="M44 92 L46 97.25 L51.61 97.53 L47.23 101.05 L48.7 106.47 L44 103.4 L39.3 106.47 L40.77 101.05 L36.39 97.53 L42 97.25 Z" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-linejoin="round"/><path class="rstar" d="M76 92 L78 97.25 L83.61 97.53 L79.23 101.05 L80.7 106.47 L76 103.4 L71.3 106.47 L72.77 101.05 L68.39 97.53 L74 97.25 Z" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-linejoin="round"/><path d="M53 110.5 Q60 120 67 110.5 Z" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/></g><g id="rMoodListen"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.156"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.192"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.156"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.192"/><circle cx="44" cy="100" r="7" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><circle cx="76" cy="100" r="7" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><circle cx="41.5" cy="97.5" r="2" fill="#ffffff" opacity=".85"/><circle cx="73.5" cy="97.5" r="2" fill="#ffffff" opacity=".85"/><ellipse cx="60" cy="114" rx="2.6" ry="2.2" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/></g><g id="rMoodCook"><g class="rcooke"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><rect x="39" y="98" width="10" height="11" rx="5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><rect x="71" y="98" width="10" height="11" rx="5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/></g><path d="M54.5 114 Q60 117.5 65.5 114" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="2.4" stroke-linecap="round"/></g><g id="rMoodSleep"><circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.059"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.072"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.059"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.072"/><path d="M38.5 101 Q44 103.5 49.5 101 M70.5 101 Q76 103.5 81.5 101" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="2.6" stroke-linecap="round" opacity=".8"/><ellipse class="rsnore" cx="60" cy="114" rx="2.4" ry="2.4" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity=".8"/></g>';
  // 0.7.3 thinking face, drawn inline so CSS can move its parts: the eyes glide up-left ↔ up-right and the mouth tilts one way, then the other (in step with the sway).
  // 0.7.9.2: every face is built the same way so a tap can steer it (gaze below): .rlook moves the eyes, .rgz the (now empty) glint layer.
  const GLINTS = '', EYES = '<circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><rect x="38.5" y="93" width="11" height="14" rx="5.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><rect x="70.5" y="93" width="11" height="14" rx="5.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/>', TEYES = '<circle cx="44" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="44" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><circle cx="76" cy="100" r="13" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.130"/><circle cx="76" cy="100" r="9.5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))" opacity="0.160"/><rect x="39" y="94" width="10" height="12" rx="5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/><rect x="71" y="94" width="10" height="12" rx="5" fill="#c6f432" style="fill:var(--t-accent-hi,var(--t-accent,#c6f432))"/>';
  const FACE_T = `<g class="rft"><g class="rlook"><g class="reye">${TEYES}<g class="rgz"><g class="rgl">${GLINTS}</g></g></g></g>`
    + '<path class="rmo" d="M56 114 H64" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="2.4" stroke-linecap="round"/></g>';
  // 0.7.4.3 idle face drawn inline (same look as #rFaceIdle) so the eyes can glance toward a tap on the screen
  const FACE_I = `<g class="rfi0"><g class="rblink"><g class="ridle"><g class="rlook">${EYES}<g class="rgz"><g class="rgi">${GLINTS}</g></g></g></g></g>`
    + '<path d="M54.5 113 Q60 116.5 65.5 113" fill="none" stroke="#c6f432" style="stroke:var(--t-accent-hi,var(--t-accent,#c6f432))" stroke-width="2.4" stroke-linecap="round" opacity=".9"/></g>';
  // the moods every robot carries (hidden until its host asks for one); the Gym Coach also carries two sweat drops for the workout idle
  const MOODS = ['Warn', 'Happy', 'Work', 'Hello', 'Star', 'Listen', 'Cook', 'Sleep'].map(m => `<use class="rm rm${m}" href="#rMood${m}"/>`).join('');
  const DRIPS = '<g class="rdrips"><use class="rdrip" href="#rDrop"/><use class="rdrip d2" href="#rDrop" x="72"/></g>';
  // 0.7.9 robots feel alive: every idle robot slowly looks around and blinks (CSS .ridle / .rblink / .rgi).
  // 0.7.9.2 the look follows the real direction of a tap, all the way round: the eyes shift a little toward it and the white glints move further
  // inside each eye the same way (tap below = looks down, tap left = looks left), then everything eases back to looking straight ahead.
  // Every robot on screen does it (bubbles, coach pills, chat faces, header robots, thinking faces). While it looks, its own idle / thinking
  // eye motion pauses where it is and the tap offset is measured from there, so the look lands exactly on the tap and nothing jumps.
  // The Gym Coach robot in the live workout header (.sescoach) also FOLLOWS a finger that stays down and moves, and holds the look a bit longer.
  // Off with Reduce Motion.
  const tr2 = el => { const m = getComputedStyle(el).transform; if(!m || m === 'none') return { x: 0, y: 0 }; const d = new DOMMatrixReadOnly(m); return { x: d.e, y: d.f }; };
  function look(svg, e, hold){ const host = svg.closest('button, .aibub, .sescoach, .cav, .aiface') || svg;
    if(host.contains(e.target) || host.classList.contains('drag') || svg.closest('.kill')) return;
    const r = svg.getBoundingClientRect(); if(!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .726), d = Math.hypot(dx, dy) || 1, k = Math.min(1, .55 + d / 180), ux = dx / d * k, uy = dy / d * k;
    svg.classList.add('gz');   // pause the idle / thinking eye motion where it is (CSS)
    svg.querySelectorAll('.rlook').forEach(g => { const gz = g.querySelector('.rgz');
      const a = tr2(g.querySelector('.reye') || g.parentNode), b = tr2(gz.firstElementChild);   // where the paused animations hold the eyes (.reye / .ridle) and glints (.rgl / .rgi) now
      g.style.transition = gz.style.transition = 'transform .32s cubic-bezier(.2,.8,.3,1)';
      g.style.transform = `translate(${(ux * 4 - a.x).toFixed(2)}px,${(uy * 3.5 - a.y).toFixed(2)}px)`;
      gz.style.transform = `translate(${(ux * 5.6 - b.x).toFixed(2)}px,${(uy * 7.6 - b.y).toFixed(2)}px)`; });
    svg.querySelectorAll('.rm').forEach(u => { u.style.transition = 'transform .32s cubic-bezier(.2,.8,.3,1)'; u.style.transform = `translate(${(ux * 4).toFixed(2)}px,${(uy * 3.5).toFixed(2)}px)`; });   // a mood face looks the same way
    clearTimeout(svg._gt); svg._gt = setTimeout(() => { svg.querySelectorAll('.rlook, .rgz, .rm').forEach(g => { g.style.transition = 'transform .8s ease-in-out'; g.style.transform = ''; });
      svg._gt = setTimeout(() => svg.classList.remove('gz'), 820); }, hold || 1100); }
  let gazeDown = false, gazeRaf = 0, gazeEv = null;
  const gazeOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('pointerdown', e => { gazeDown = true; if(gazeOff()) return;
    document.querySelectorAll('svg.robot').forEach(s => look(s, e, s.closest('.sescoach') ? 1800 : 0)); }, { capture: true, passive: true });
  document.addEventListener('pointermove', e => { if(!gazeDown || gazeOff()) return; gazeEv = e;   // only the header robot follows a moving finger (one read per frame)
    if(!gazeRaf) gazeRaf = requestAnimationFrame(() => { gazeRaf = 0; document.querySelectorAll('.sescoach svg.robot').forEach(s => look(s, gazeEv, 1800)); }); }, { capture: true, passive: true });
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { gazeDown = false; }, { capture: true, passive: true }));
  // owner 2026-12-15 coach moods: mood(el, m, ms) puts a robot's host in a mood (layout.css "coach moods"), for ms milliseconds when given; m '' clears it.
  // Late at night (23:00–06:00) the coach pills and bubbles get sleepy while nothing is waiting for you (body.rsleep).
  function mood(el, m, ms){ if(!el) return; clearTimeout(el._mt); if(m) el.dataset.mood = m; else delete el.dataset.mood;
    if(m && ms) el._mt = setTimeout(() => { if(el.dataset.mood === m) delete el.dataset.mood; }, ms); }
  const sleepy = () => { const h = new Date().getHours(); if(document.body) document.body.classList.toggle('rsleep', h >= 23 || h < 6); };
  sleepy(); setInterval(sleepy, 60000); addEventListener('DOMContentLoaded', sleepy);
  function robotDefs(){ if($('rRobotDefs')) return; const d = document.createElement('div'); d.id = 'rRobotDefs';
    d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${ROBOT_DEFS}</defs></svg>`; document.body.appendChild(d); }
  // the robot as an <svg>: kind 'chef' | 'gym' | 'fridge' | 'tour'; think = gliding eyes + sway (Reduce Motion shows the idle face); every robot also carries the X-eyes face for the trash drag
  function robot(kind, size, think){ robotDefs(); const base = { gym: 'rGymBase', fridge: 'rClerkBase', tour: 'rTourBase' }[kind] || 'rChefBase', w = size || 40, h = Math.round(w * 146 / 120);
    const face = (think ? FACE_T + '<use class="rfi" href="#rFaceIdle"/>' : FACE_I) + MOODS + '<use class="rfx" href="#rFaceX"/>';
    const top = base === 'rChefBase' ? '<g class="rhat"><use href="#rHat"/></g><use href="#rVisorChef"/>' : '';
    const over = kind === 'gym' ? '<use href="#rGymOver"/><use class="rdrop1" href="#rDrop"/>' + DRIPS : '';
    return `<svg class="robot rk-${kind === 'gym' || kind === 'tour' ? kind : kind === 'fridge' ? 'x' : 'chef'}" width="${w}" height="${h}" viewBox="0 -6 120 146" style="--rd:-${(Math.random() * 7).toFixed(1)}s;--rb:-${(Math.random() * 5).toFixed(1)}s" aria-hidden="true"><g class="rbody"><g${think ? ' class="rtilt"' : ''}><use href="#${base}"/>${top}${face}${over}</g></g></svg>`; }
  const OK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function bubble(st){ let b = $('aiBub');
    if(st === 'hide'){ if(b) b.remove(); bubTrash(false); return; }
    if(!b){ b = document.createElement('button'); b.id = 'aiBub'; b.type = 'button'; b.className = 'aibub'; document.body.appendChild(b);
      b.addEventListener('click', () => { if(b._dragged){ b._dragged = false; return; }
        if(b.classList.contains('ready')){ const ids = B.show; bubble('hide'); ids.forEach(id => { if($(id) && !$(id).classList.contains('open')) open(id); }); } else toast(t('aiStill'), undefined, undefined, 'coach'); });
      drag(b, () => { if(B.jobs){ B.drop = true; B.ctls.forEach(c => c.abort()); } B.show = []; bubble('hide'); }, 'aiBub'); }
    const run = st === 'run';
    b.className = 'aibub ' + st + ' r' + B.robot; b.dataset.area = B.area; areaSync(); if(run && B.mood) b.dataset.mood = B.mood; else delete b.dataset.mood;
    b.innerHTML = (run ? '<span class="rglow"></span>' : '') + `<span class="rcore">${robot(B.robot, 40, run)}</span>` + (run ? '' : `<b class="rok">${OK_SVG}</b>`);
    b.setAttribute('aria-label', run ? t('aiThinking') : t('aiReady')); if(st === 'ready') Phone.haptic(); }

  // 0.7.3: any robot bubble can be dragged up and down; let go and it snaps to the nearest side (left / right edge) and remembers the spot (ui[key]).
  // With onGone (the AI-job bubble): dragging shows a faint trash circle at the bottom centre; over it the bubble glows red and the robot's eyes
  // turn to X's; let go there and onGone() runs. Refinements (change 18): coach bubbles pass no onGone, so they have no bin; they pass
  // h = { start(), move(cx, cy) (the bubble's centre, once per frame), end(p, s) → true when it took the bubble (p = its offset, s = the drag) }.
  const EDGE = 14, BSZ = 64, rmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bubTrash(on){ let tr = $('aiTrash');
    if(!tr){ if(!on) return; tr = document.createElement('div'); tr.id = 'aiTrash'; tr.className = 'aitrash'; tr.setAttribute('aria-hidden', 'true');
      tr.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M18 7l-.9 12.1a2 2 0 0 1-2 1.9H8.9a2 2 0 0 1-2-1.9L6 7M10 11v6M14 11v6"/></svg>';
      document.body.appendChild(tr); tr.getBoundingClientRect(); }
    tr.classList.toggle('show', on); if(!on) tr.classList.remove('hot'); return tr; }
  function bubLimits(){ const H = innerHeight, hd = document.querySelector('section.page:not(.hide)>header'), rail = $('rail');
    const top = (hd ? hd.getBoundingClientRect().bottom : 60) + 6, rt = rail && rail.getClientRects().length ? rail.getBoundingClientRect().top : H - 24;
    return { top, bot: Math.max(top, rt - BSZ - 12) }; }   // Refinements: a coach chat opens from the top right wherever its bubble rests, so a coach bubble may rest low too
  function place(el, key){ const p = typeof ui !== 'undefined' && ui[key]; if(!p){ ['left', 'top', 'right', 'bottom'].forEach(k => el.style.removeProperty(k)); return; }
    const L = bubLimits(), y = Math.min(L.bot, Math.max(L.top, p.y * innerHeight));
    el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.top = y + 'px'; el.style.left = (p.s === 'l' ? EDGE : innerWidth - BSZ - EDGE) + 'px'; }
  // 0.7.9.1: on the shared drag helper (ui.js dragger): the bubble follows the finger 1:1 as a transform (its left/top stay put while
  // moving), rubber-bands past the screen edges, then springs to its side carrying the finger's speed. Dropped on the trash: it shrinks
  // and fades into the circle, the circle closes, then onGone() runs.
  function drag(el, onGone, key, h){ let base = null, tc = null, tr = null, hot = false; h = h || {};
    place(el, key); addEventListener('resize', () => { if(el.isConnected && !el._home) place(el, key); });
    const pos = s => { const W = innerWidth - el.offsetWidth, H = innerHeight - el.offsetWidth, L = base.x + s.ox + s.dx, T = base.y + s.oy + s.dy;   // where the finger puts it, edges rubber-banded
      const x = L < 0 ? rubber(L, 80) : L > W ? W + rubber(L - W, 80) : L, y = T < 0 ? rubber(T, 80) : T > H ? H + rubber(T - H, 80) : T;
      return { x: x - base.x, y: y - base.y }; };
    dragger(el, { slop: 8,
      item: () => (el._home && !h.lift) || el.classList.contains('gone') ? null : el,   // _home: a coach bubble whose chat is open; h.lift: it may be pulled away (its start() closes the chat)
      start: s => { const r = el.getBoundingClientRect(); el.getAnimations().forEach(a => a.cancel());
        base = { x: el.offsetLeft, y: el.offsetTop }; s.ox = r.left - base.x; s.oy = r.top - base.y;   // a glide still under way carries on from where it is
        el.style.transition = 'none'; el.style.willChange = 'transform'; el.classList.add('drag'); hot = false;
        if(onGone){ tr = bubTrash(true); const t = tr.getBoundingClientRect(); tc = { x: t.left + t.width / 2, y: t.top + t.height / 2 }; }
        if(h.start) h.start(); },
      move: s => { const p = pos(s), w = el.offsetWidth; el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
        if(h.move) h.move(base.x + p.x + w / 2, base.y + p.y + w / 2);
        if(!onGone) return;
        const near = Math.hypot(base.x + p.x + w / 2 - tc.x, base.y + p.y + w / 2 - tc.y) < 56;
        if(near !== hot){ hot = near; el.classList.toggle('kill', near); tr.classList.toggle('hot', near); if(near) Phone.haptic(); } },
      end: (s, ok) => { const p = pos(s), w = el.offsetWidth; el.classList.remove('drag'); el.style.willChange = '';
        el._dragged = true; setTimeout(() => { el._dragged = false; }, 60);
        if(h.end && h.end(p, ok ? s : null)) return;   // taken (a coach bubble landing in its pill)
        if(onGone && hot && ok){ el.classList.add('gone'); Phone.haptic(); tr.classList.remove('hot');
          const to = { x: tc.x - w / 2 - base.x, y: tc.y - w / 2 - base.y, s: .25 };
          springTo(el, { x: p.x, y: p.y }, to, null, { k: 320, damp: 1, fill: 'forwards', op: [1, 0] });
          setTimeout(() => bubTrash(false), rmo() ? 0 : 200); setTimeout(onGone, rmo() ? 0 : 380); return; }   // into the bin, the bin closes, then onGone
        if(onGone) bubTrash(false); el.classList.remove('kill');
        const L = bubLimits(), side = base.x + p.x + w / 2 < innerWidth / 2 ? 'l' : 'r', y = Math.min(L.bot, Math.max(L.top, base.y + p.y));
        if(typeof ui !== 'undefined'){ ui[key] = { s: side, y: y / innerHeight }; saveUI(); }
        const from = { x: base.x + p.x, y: base.y + p.y }; el.style.transform = ''; place(el, key);   // its new spot, in one layout change...
        const nb = { x: el.offsetLeft, y: el.offsetTop };
        springTo(el, { x: from.x - nb.x, y: from.y - nb.y }, { x: 0, y: 0 }, { x: s.vx, y: s.vy }, { damp: .8 })   // ...and the spring carries it there from under the finger
          .finished.then(() => { el.style.transition = ''; }, () => {}); } });
  }

  // the "AI" pill that replaces ✨ on AI buttons; label() turns a '✨ Text' string into 'Text <AI>' (html = the string is already markup)
  const badge = () => '<span class="aibadge">AI</span>';
  // 0.7.9.1 one rule: a control that OPENS A CHAT shows that helper's face (chef = Food Coach, gym = Gym Coach, fridge = Kitchen); a one-tap AI job keeps badge()
  const face = (kind, size) => `<span class="aiface" aria-hidden="true">${robot(kind, size || 20)}</span>`;
  function label(s, html){ s = String(s ?? ''); if(!s.includes('✨')) return html ? s : esc(s);
    const plain = s.replace(/✨\s?/g, '').trim(); if(!html) return `${esc(plain)} ${badge()}`;
    const i = plain.indexOf('<'); return i > 0 ? `${plain.slice(0, i).trim()} ${badge()}${plain.slice(i)}` : `${plain} ${badge()}`; }

  // Food Preferences (profile.foodPrefs) as one rule for every prompt that suggests food; '' when nothing is set
  function dietRules(){
    const fp = (typeof profile !== 'undefined' && profile.foodPrefs) || {}, extra = s => String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
    const al = [...(fp.allergies || []).map(k => t('fpA_' + k)), ...extra(fp.allergyText)], av = [...(fp.avoid || []).map(k => t('fpD_' + k)), ...extra(fp.avoidText)];
    if(!al.length && !av.length) return '';
    return '\nFood rules (strict, never break them): ' + (al.length ? `the user is ALLERGIC to: ${al.join(', ')}; never suggest or include these or anything made with them. ` : '') + (av.length ? `The user does not eat / avoids: ${av.join(', ')}; never suggest or include these.` : '');
  }

  // 0.7.9 what the app has learned from the user's own logs (js/know.js, rebuilt once a day on the phone), for coach and suggestion prompts.
  // topic 'food' | 'gym': that part in full, the other in one line; '' when nothing is learned yet. Never shown on screen.
  // Athlete OS: the block now comes from the context engine (js/athlete/context.js through Supervisor): today's state, the user's own
  // notes, recent changes and the daily summary, filtered by what this specialist may see and cut to its budget. sp = specialist id
  // (optional; the coach answering right now, else the topic's default). The old daily-summary block below stays as the fallback.
  function knows(topic, sp){
    if(typeof Supervisor !== 'undefined'){ try{ return Supervisor.context(topic, sp); }catch(e){ console.warn('athlete context', e); } }
    const k = Store.load('aiKnow', null); if(!k) return '';
    const parts = [k.body, topic === 'gym' ? k.gym : k.food, topic === 'gym' ? k.foodShort : k.gymShort].filter(Boolean);
    if(!parts.length) return '';
    return '\nWhat the app has learned about this user from their own logs (use it quietly so suggestions fit them; do not list it back or ask about what it already says; what they ask for now comes first): ' + parts.join(' ');
  }

  // Athlete OS · persona (js/athlete/persona.js): the ONE personality the coaches share, for the coach id asking (chef, gym…, fridge).
  // words(n): a reply word limit scaled by the user's Length setting. Without Persona: '' and n, so prompts still work.
  const voice = sp => typeof Persona !== 'undefined' ? Persona.voice(sp) + '\n' : '';
  const words = n => typeof Persona !== 'undefined' ? Persona.words(n) : n;

  async function ask(prompt, img, onTry, outer, opts){
    // Coaches 2.0: the daily cap (Settings › AI › Usage). Past it nothing is sent; near it (80%) one warning a day.
    if(typeof AIUsage !== 'undefined' && AIUsage.cap){ const c = AIUsage.cap(), n = AIUsage.usedToday();
      if(c && n >= c) throw Object.assign(new Error(t('aiErrCap')), { kind: 'cap' });
      if(c && n >= Math.floor(c * .8) && !(ui.ai && ui.ai.capW === todayKey())){ ui.ai = Object.assign(ui.ai || {}, { capW: todayKey() }); saveUI(); setTimeout(() => toast(t('aiCapNear', { n, c }), undefined, undefined, 'usage'), 300); } }
    count();
    if(opts && opts.quiet) return call(prompt, img, onTry, outer, opts);   // background jobs (recovery check) stay invisible
    const ctl = new AbortController(); if(outer){ if(outer.aborted) ctl.abort(); else outer.addEventListener('abort', () => ctl.abort()); }
    if(!B.jobs){ B.drop = false; B.was = [...document.querySelectorAll('.overlay.open')].map(o => o.id).filter(id => id !== 'ovAsk'); B.pending = []; B.closed = []; B.was.forEach(id => close(id)); toast(t('aiBg'), undefined, undefined, 'coach'); }
    B.robot = (opts && opts.robot) || (location.hash.startsWith('#gym') ? 'gym' : 'chef'); B.mood = (opts && opts.mood) || ''; if(!B.jobs) B.area = areaNow();   // mood 'cook': a recipe on the way
    B.jobs++; B.ctls.push(ctl); bubble('run'); let ok = false;
    try{ const r = await call(prompt, img, onTry, ctl.signal, opts); ok = true; return r; }
    finally{ B.jobs--; B.ctls = B.ctls.filter(c => c !== ctl);
      if(!B.jobs){ B.defer = true; setTimeout(() => { B.defer = false;
        if(!ok || B.drop){ bubble('hide'); if(B.drop){ B.drop = false; return; } B.was.forEach(id => { if($(id) && !$(id).classList.contains('open')) open(id); }); return; }   // failed or cancelled: put things back
        B.show = [...new Set([...B.was.filter(id => !B.closed.includes(id)), ...B.pending])];
        if(!B.show.length){ bubble('hide'); return; } bubble('ready'); }, 0); } }
  }

  // Food Coach 2.0: an AI failure in plain words for the chat (never the provider's own text, HTTP codes or model names)
  function friendly(err){
    const k = err && err.kind;
    if(k === 'unsupported' && (err.nosearch || err.nophoto)) return err.message;   // already says what the picked provider can't do and where to change it
    if(err && err.plain) return err.message;   // the shared AI's own words (a limit, a pause)
    if(err && err.nokey) return t('aiErrNoKey');
    if(k === 'cap') return t('aiErrCap');
    if(err && err.refused) return t('aiErrRefused');
    if(err && err.nomodel) return t('aiErrModel');
    // a request the provider turned down (HTTP 4xx other than key / quota / model) is something to fix in Settings, so its short reason is shown
    if(k === 'other' && err.status >= 400 && err.status < 500 && (err.why || err.message)) return t('aiErrOther') + ' (' + String(err.why || err.message).slice(0, 90) + ')';
    return t(err && err.nokey ? 'aiErrKey' : k === 'auth' ? 'aiErrKey' : k === 'rate' ? 'aiErrLimit' : k === 'network' ? 'aiErrOffline' : k === 'timeout' || k === 'overloaded' ? 'aiErrBusy' : 'aiErrOther');
  }
  // can the picked provider do this kind of job? 'vision' (photos) · 'search' (web look-ups) · 'json'
  const can = cap => { const p = AIProvider.active(); return !!(p.capabilities || {})[cap]; };

  // Settings › AI › Test Key: tests the key of provider `id` (default: the one in use) and, when it works, keeps it in THAT provider's own slot
  // (Gemini: settings.geminiKey, the others: settings.aiKeys[id]). It never changes which provider is in use.
  async function testKey(k, id){
    const p = AIProvider.registry[id] || AIProvider.active(), n = await p.testKey(k);
    if(p.id === 'gemini'){ if(k !== settings.geminiKey){ settings.geminiKey = k; Store.save('settings', settings); Store.save('models', null); } }
    else if(((settings.aiKeys || {})[p.id] || '') !== k){ settings.aiKeys = { ...(settings.aiKeys || {}), [p.id]: k }; Store.save('settings', settings); }
    aiGate(); return n;
  }

  // 0.7.9.2 the one "thinking" sign for every AI wait: three dots, one hops up and lands, then the next, then the next, a short rest, repeat
  // (theme.css .tdots; Reduce Motion: they light up in turn). dots(text) puts it after a text, dropping the text's own "…".
  const DOTS = '<span class="tdots" aria-hidden="true"><i></i><i></i><i></i></span>';
  const untail = s => String(s || '').replace(/\s*(…|\.{3})\s*$/, '');
  const dots = text => text == null ? DOTS : `${esc(untail(text))}${DOTS}`;
  // a status line (like status() in core.js) that shows the dots while the AI works
  const wait = (el, text) => { if(!el) return; el.innerHTML = dots(text); el.classList.add('show'); el.classList.remove('err'); };
  return {
    dots, untail, wait, mood,
    areaSync,
    ask, dietRules, knows, friendly, voice, words, can, hasKey: () => { const p = AIProvider.active(); return p.ready ? p.ready() : !!key(); }, listModels: () => GeminiProvider.listModels(), modelsOf: async id => id === 'gemini' || !AIProvider.registry[id] ? GeminiProvider.listModels() : (AIProvider.registry[id].found || []), bestModels: n => GeminiProvider.bestModels(n), testKey, busy: () => B.jobs > 0, robot, badge, face, label, drag,
    // while an answer is landing, windows it opens wait behind the bubble (called by open/close)
    holdOpen(id){ if(!B.defer) return false; B.pending.push(id); return true; },
    noteClose(id){ if(B.defer) B.closed.push(id); },
  };
})();

const gemini = AI.ask;

// photos for the AI: at most 1600 px, JPEG (receipts: up to 3072 px at high quality, so small print stays sharp)
function shrink(file, max, q){
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, (max || 1600) / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q || 0.85).split(',')[1]); };
    img.onerror = () => rej(new Error('photo')); img.src = url;
  });
}
