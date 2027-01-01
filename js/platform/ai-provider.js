// AI providers (0.8 prep, Athlete OS step 1): the one place that knows how to talk to a specific AI company.
// Food Track · Gym Buddy — AI.* in ai.js (bubble, counter, prompts) never builds a request itself; it hands a normalized request to AIProvider.run().
// Today only Gemini works (the user's own key, straight from the phone). When the small server arrives in 0.8, a provider that talks to the
// server replaces GeminiProvider here and nothing that asks the AI has to change.
//
// Normalized request   { prompt, images: [base64 jpeg], json: true, search: false, tier: 'default' | 'advanced', timeoutMs, deadlineMs, retries, task }
//   timeoutMs  one try on one model (default 30 s; 60 s for advanced / search)
//   deadlineMs the WHOLE request: model list, every try, retry and pause together (default 60 s; 120 s for advanced / search). V3 hardening:
//              before this, ten busy models could keep the bubble spinning for five minutes or more.
//   json   the answer must be a JSON object (checked here; an unreadable answer counts as a failed try)
//   search the provider may look things up on the web (Gemini cannot do this and JSON answer mode at once, so the JSON is cut out of the text)
//   tier   'default' = the model chosen in Settings; 'advanced' = the strongest model the key allows (receipts)
//   retries  extra tries on the SAME model after a busy / rate-limit / network error (default 0: the next model is tried instead)
//   task   optional short label for the usage page ('receipt'), never the user's text
//   model  optional: try this model first (a specialist's own choice); ctx: letters of athlete context in the prompt (usage numbers only)
//   cacheFrom optional: the prompt from this letter on is fixed instructions, the same every time (Claude reuses it from its cache; others ignore it)
//   effort optional: how hard the model thinks ('low' | 'medium' | 'high'; Claude only; unset = the model's default)
// Normalized response  { text, json, usage: { input, output, total, cacheRead?, cacheWrite? } | null, model, provider, ms, tries }
//   usage is null when the provider did not report tokens: it is never made up and never 0.
// Normalized error     Error with .kind: 'auth' | 'rate' | 'overloaded' | 'timeout' | 'network' | 'bad_output' | 'cancelled' | 'unsupported' | 'other'
//                      .retryable (worth trying again), .fatal (stop at once: a bad key fails on every model), .cancelled, .status
// Capabilities         { vision, search, json, searchWithJson, usage, cache }

const AIKinds = {   // retry: waiting a moment helps; wait: pause before the next try
  auth: { retry: false }, rate: { retry: true, wait: true }, overloaded: { retry: true, wait: true }, timeout: { retry: true }, network: { retry: true, wait: true },
  bad_output: { retry: false }, cancelled: { retry: false }, unsupported: { retry: false }, other: { retry: false },
};
function aiError(kind, message, extra){
  return Object.assign(new Error(message), { kind, retryable: !!(AIKinds[kind] || {}).retry }, kind === 'cancelled' ? { cancelled: true } : null, extra);
}

// the answer text → an object (plain JSON, JSON in a ```fence, or JSON inside other text); null when there is none.
// Coaches 3.0 A3 (forgiving answers): also a fence in the middle of the text, trailing commas, and an answer cut off half way (the open
// string, lists and objects are closed, an unfinished last field is dropped) — what is usable is kept instead of becoming an error.
function aiParseJSON(txt){
  txt = String(txt == null ? '' : txt);
  try{ return JSON.parse(txt.replace(/^\s*```(json)?|```\s*$/g, '').trim()); }catch(e){}
  const f = txt.match(/```(?:json)?\s*([\s\S]*?)```/); if(f) try{ return JSON.parse(f[1].trim()); }catch(e){}
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
  if(a !== -1 && b > a){ const s = txt.slice(a, b + 1); try{ return JSON.parse(s); }catch(e){}
    try{ return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')); }catch(e){} }
  return a !== -1 ? aiCloseJSON(txt.slice(a)) : null;
}
// an answer cut off half way: close what is open, dropping an unfinished last field; null when nothing usable is left
function aiCloseJSON(s){
  let cut = s.length;
  for(let n = 0; n < 60 && cut > 1; n++){
    const part = s.slice(0, cut), st = []; let q = false, esc = false;
    for(const ch of part){
      if(q){ if(esc) esc = false; else if(ch === '\\') esc = true; else if(ch === '"') q = false; continue; }
      if(ch === '"') q = true; else if(ch === '{') st.push('}'); else if(ch === '[') st.push(']'); else if(ch === '}' || ch === ']') st.pop(); }
    // a number or word cut off at the very end (120 cut to 12) could be wrong: dropped too
    if(!n && !q && /[\w.\-]$/.test(part.trimEnd())){ const k = Math.max(part.lastIndexOf(','), part.lastIndexOf('{'), part.lastIndexOf('[')); if(k <= 0) break; cut = k; continue; }
    // a value cut off inside its text is dropped (a half name would be wrong data) — except the coach's reply, kept with "…"
    if(q && !/"reply"\s*:\s*"(?:[^"\\]|\\.)*$/.test(part)){ const k = Math.max(part.lastIndexOf(',', cut - 1), part.lastIndexOf('{', cut - 1), part.lastIndexOf('[', cut - 1)); if(k <= 0) break; cut = k; continue; }
    const body = (part + (q ? '…"' : '')).replace(/[,:\s]+$/, '').replace(/,\s*([}\]])/g, '$1');
    try{ const o = JSON.parse(body + st.reverse().join('')); if(o && typeof o === 'object') return o; }catch(e){}
    const k = Math.max(part.lastIndexOf(',', cut - 2), part.lastIndexOf('{', cut - 2), part.lastIndexOf('[', cut - 2)); if(k <= 0) break;
    cut = k; }   // back to before the last comma / opening: the unfinished field (or empty object) goes
  return null;
}
// Coaches 3.0 A3: a coach answer that is plain text instead of JSON is still an answer: { reply } from the "reply" field of broken JSON,
// or the text itself; null when there are no words in it
function aiProse(txt){
  let s = String(txt == null ? '' : txt).replace(/```(?:json)?/g, '').trim();
  const m = s.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if(m){ try{ s = JSON.parse('"' + m[1] + '"'); }catch(e){ s = m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"'); } }
  else if(/^[\[{]/.test(s)) return null;
  s = s.trim().slice(0, 2000);
  return /\p{L}{2}/u.test(s) ? s : null;
}

const GeminiProvider = (() => {
  const GAPI = 'https://generativelanguage.googleapis.com/v1beta/models', TIMEOUT = 30000;
  const key = () => settings.geminiKey || '';
  const info = { id: 'gemini', name: 'Google Gemini', implemented: true, capabilities: { vision: true, search: true, json: true, searchWithJson: false, usage: true } };

  // Free Gemini models get overloaded, so every model the key can use is tried, each for at most 30 s, until one answers.
  function sortModels(names){
    const ver = n => { const m = n.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
    const tier = n => /latest/.test(n) ? 0 : /preview|exp/.test(n) ? 2 : 1;
    const kind = n => /flash-lite/.test(n) ? 1 : /flash/.test(n) ? 0 : /pro/.test(n) ? 3 : 2;
    return names.sort((a, b) => tier(a) - tier(b) || ver(b) - ver(a) || kind(a) - kind(b));
  }
  // the strongest first: Pro, then Flash, then the rest, Lite last; newest version first within each
  function bestModels(names){
    const ver = n => /latest/.test(n) ? 99 : (n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1] * 1;
    const kind = n => /flash-lite/.test(n) ? 3 : /pro/.test(n) ? 0 : /flash/.test(n) ? 1 : 2;
    return [...names].filter(n => !/(gemma|nano|thinking-exp|8b)/.test(n)).sort((a, b) => kind(a) - kind(b) || ver(b) - ver(a) || (/preview|exp/.test(a) - /preview|exp/.test(b)));
  }
  async function listModels(){
    const tag = key().slice(-6), c = Store.load('models', null);
    if(c && c.tag === tag && Date.now() - c.at < 864e5 && c.list && c.list.length) return c.list;
    try{
      const r = await fetchT(`${GAPI}?pageSize=200`, { headers: { 'x-goog-api-key': key() } }, 10000);
      if(!r.ok) return [];
      const j = await r.json();
      const list = sortModels((j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map(m => m.name.replace(/^models\//, ''))
        .filter(n => /^gemini/.test(n) && !/(embed|image|tts|audio|live|aqa|robotics|computer|learnlm)/.test(n)));
      Store.save('models', { at: Date.now(), tag, list });
      return list;
    }catch(e){ return []; }
  }
  // the models to try, in order: the tiers from Settings (settings.model = default; settings.modelAdvanced = optional, else the strongest the key allows)
  async function chain(req){
    const all = await listModels(), dflt = req.model || settings.model || DEFAULT_MODEL;   // req.model: a specialist's own model (Athlete OS registry), else Settings
    if(req.tier === 'advanced') return [...new Set([settings.modelAdvanced, ...bestModels(all).slice(0, 4), dflt, 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(Boolean))].slice(0, 7);
    return [...new Set([dflt, 'gemini-flash-latest', 'gemini-flash-lite-latest', ...all])].slice(0, 10);
  }
  const timeoutFor = req => req.timeoutMs || (req.tier === 'advanced' || req.search ? 60000 : TIMEOUT);

  // ONE try on ONE model. Returns { text, usage }; throws an aiError.
  async function generate(req, model, outer){
    const parts = [{ text: req.prompt }]; [].concat(req.images || []).forEach(d => parts.push({ inline_data: { mime_type: 'image/jpeg', data: d } }));   // one photo, or several (a long receipt in parts)
    // Google Search can't be combined with the JSON-only answer mode
    const gen = req.search ? { temperature: 0 } : { ...(req.json === false ? {} : { responseMimeType: 'application/json' }), temperature: req.images && req.images.length || req.tier === 'advanced' ? 0 : 0.6 };
    const body = JSON.stringify({ contents: [{ parts }], generationConfig: gen, ...(req.search ? { tools: [{ google_search: {} }] } : {}) });
    let r, j = null;
    try{
      r = await fetchT(`${GAPI}/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key() }, body }, timeoutFor(req), outer);
      try{ j = await r.json(); }catch(e){}
    }catch(e){
      if(outer && outer.aborted) throw aiError('cancelled', t('cancelled'));
      if(e && e.name === 'AbortError') throw aiError('timeout', t('timedOut'));
      throw aiError('network', (e && e.message) || 'network');
    }
    if(!r.ok){
      const msg = (j && j.error && j.error.message) || `HTTP ${r.status}`;
      // a bad key won't work on any model, so stop right away
      if(r.status === 401 || /api key not valid|api_key_invalid|denied access/i.test(msg)) throw aiError('auth', t('keyBad', { e: msg.replace(/\.\s*$/, '') }), { fatal: true, status: r.status });
      const short = msg.length > 90 ? msg.slice(0, 90) + '…' : msg;
      throw aiError(r.status === 429 ? 'rate' : r.status >= 500 ? 'overloaded' : 'other', short, { status: r.status, retryAfterMs: retryAfter(j, msg), ...(r.status === 404 ? { nomodel: true } : {}) });
    }
    const text = (j?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    const u = j && j.usageMetadata, usage = u && u.totalTokenCount != null
      ? { input: u.promptTokenCount ?? null, output: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0), total: u.totalTokenCount } : null;
    return { text, usage };
  }

  // Food Coach 2.0: how long Gemini asks us to wait after a 429 (RetryInfo.retryDelay "37s"); a daily quota → 10 minutes; null = not said
  function retryAfter(j, msg){
    const d = ((j && j.error && j.error.details) || []).find(x => x && x.retryDelay), s = d && parseFloat(d.retryDelay);
    if(s > 0) return Math.round(s * 1000);
    return /per ?day|daily/i.test(msg || '') ? 600000 : null;
  }

  // Settings › Test key: how many Gemini models this key can use (the caller saves the key if it works)
  async function testKey(k){
    const r = await fetchT(`${GAPI}?pageSize=200`, { headers: { 'x-goog-api-key': k } }, 12000);
    const j = await r.json().catch(() => ({}));
    if(!r.ok) throw new Error((j.error && j.error.message) || `HTTP ${r.status}`);
    return (j.models || []).filter(m => /^models\/gemini/.test(m.name) && (m.supportedGenerationMethods || []).includes('generateContent')).length;
  }
  return { ...info, models: { default: DEFAULT_MODEL, advanced: '' }, ready: () => !!key(), chain, generate, testKey, listModels, bestModels, timeoutFor };
})();

// Food Coach 2.0: the other providers. Same normalized request / response / errors as Gemini, so no feature changes when one is picked.
// Picked by settings.provider ('gemini' default | 'openai' | 'openrouter' | 'anthropic'); key settings.aiKeys[id]; models settings.aiModels[id] =
// { default, advanced }; settings.aiBase[id] = another address (the app's own server later: it holds the key, so a shipped app carries none and
// the key can be left empty). Settings › AI picks the provider and keeps each one's key and models apart (wire/08 drawAiProv).
// Never a silent switch to a paid provider: run() only uses the provider that is picked.
const aiCfg = (id, k) => { const s = typeof settings !== 'undefined' ? settings : {}; return ((s[k] || {})[id]); };
function aiHttpError(status, msg, extra){
  const short = String(msg || `HTTP ${status}`).slice(0, 90);
  if(status === 401 || status === 403) return aiError('auth', t('keyBad', { e: short }), { fatal: true, status, ...(extra && extra.code ? { code: extra.code } : {}) });
  return aiError(status === 429 ? 'rate' : status >= 500 || status === 529 ? 'overloaded' : 'other', short, { status, ...(status === 404 ? { nomodel: true } : {}), ...(extra || {}) });
}
async function aiPost(url, headers, body, ms, outer){
  let r, j = null;
  try{ r = await fetchT(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }, ms, outer); try{ j = await r.json(); }catch(e){} }
  catch(e){
    if(outer && outer.aborted) throw aiError('cancelled', t('cancelled'));
    if(e && e.name === 'AbortError') throw aiError('timeout', t('timedOut'));
    throw aiError('network', (e && e.message) || 'network');
  }
  if(!r.ok){ const ra = r.headers && r.headers.get ? parseFloat(r.headers.get('retry-after')) : NaN;
    throw aiHttpError(r.status, j && j.error && (j.error.message || j.error.type), { retryAfterMs: ra > 0 ? ra * 1000 : null, ...(j && j.error && typeof j.error.code === 'string' ? { code: j.error.code } : {}) }); }
  return j || {};
}
// New models keep arriving and each family refuses different settings, so there is no list of model names to keep up to date. A model that refuses a setting
// says which one (HTTP 400 "Unsupported parameter: 'temperature' …"): the request is changed that way (setting dropped, or max_tokens ↔ max_completion_tokens)
// and sent again, and what each model needs is remembered while the app is open. Used for OpenAI, OpenRouter and Claude.
const LEARNED = {};
function learnFix(mods, msg){
  const m = String(msg || ''), next = { ...mods, drop: { ...(mods.drop || {}) } };
  const tok = m.match(/max_completion_tokens|max_tokens/); if(tok && next.tok) next.tok = tok[0] === 'max_tokens' ? 'max_completion_tokens' : 'max_tokens';   // the first one named is the one refused
  ['temperature', 'top_p', 'response_format', 'reasoning_effort'].forEach(k => { if(m.includes(k)) next.drop[k] = true; });
  return JSON.stringify(next) === JSON.stringify(mods) ? null : next;
}
async function sendAdaptive(lk, mods0, send){
  let mods = LEARNED[lk] || mods0, last = null;
  for(let i = 0; i < 4; i++){
    try{ const r = await send(mods); LEARNED[lk] = mods; return r; }
    catch(e){ last = e; if(!(e && (e.status === 400 || e.status === 422))) throw e; const next = learnFix(mods, e.message); if(!next) throw e; mods = next; }
  }
  throw last;
}
// ---- Coaches 4.0 (owner, 15 Dec 2026: "an actual helper, like chatting with ChatGPT or Claude") ----
// "Talk first": a coach writes its message as plain text, the way a person texts, and only then, when the app must do something (a food card,
// a chart, a change to propose, a fact to remember…), ONE block at the end: <app>{ …the other fields as JSON… }</app>. The text before the block
// is the "reply". An old-style JSON answer and plain words with no block still work (the same object comes back as before).
function aiTalk(txt){
  const s = String(txt == null ? '' : txt), a = s.search(/<app>/i);
  if(a < 0){ const t0 = s.replace(/<\/?a(?:p(?:p)?)?>?\s*$/i, '').trim();
    if(/^(```|\{)/.test(t0)){ const j = aiParseJSON(t0); if(j && typeof j === 'object' && !Array.isArray(j)) return j; }
    return /\p{L}{2}/u.test(t0) ? { reply: t0.slice(0, 6000), prose: true } : null; }
  const reply = s.slice(0, a).trim(), rest = s.slice(a + 5).replace(/<\/app>[\s\S]*$/i, '');
  let j = aiParseJSON(rest); if(!j || typeof j !== 'object' || Array.isArray(j)) j = {};
  if(reply) j.reply = reply.slice(0, 6000);
  return Object.keys(j).length ? j : null;
}
// the part of a streaming talk answer that can be shown already: the text before the block (a half-written "<app" is held back); nothing
// for an old-style JSON answer
function aiTalkShown(sofar){
  const s = String(sofar || ''); if(/^\s*(```|\{)/.test(s)) return '';
  const a = s.search(/<app>/i); return (a < 0 ? s.replace(/<(?:a(?:p(?:p)?)?)?$/i, '') : s.slice(0, a)).trim();
}
// the chat so far as turns, ready for a provider: [{ role: 'user' | 'assistant', text }], first one the user's, neighbours of the same role
// joined, and never ending on the user (that last user line is put in front of the new message instead). → { turns, lead }
function aiTurns(list){
  const out = [];
  (list || []).forEach(m => { const text = String((m && m.text) || '').trim(); if(!text) return; const role = m.who === 'me' || m.role === 'user' ? 'user' : 'assistant';
    const last = out[out.length - 1]; if(last && last.role === role) last.text += '\n\n' + text; else out.push({ role, text }); });
  if(out.length && out[0].role !== 'user') out.unshift({ role: 'user', text: '(I opened the chat.)' });
  let lead = ''; if(out.length && out[out.length - 1].role === 'user') lead = out.pop().text + '\n\n';
  return { turns: out, lead };
}
// OpenAI chat completions, and every service that speaks the same language (OpenRouter, a self-hosted server)
function openAICompat(id, name, base, models){
  const key = () => aiCfg(id, 'aiKeys') || '', url = () => (aiCfg(id, 'aiBase') || base).replace(/\/$/, '');
  const pick = tier => { const m = aiCfg(id, 'aiModels') || {}; return (tier === 'advanced' ? m.advanced || models.advanced : m.default || models.default); };
  return {
    id, name, implemented: true, capabilities: { vision: true, search: false, json: true, searchWithJson: false, usage: true, streaming: false, turns: true, talk: true }, models,
    ready: () => !!key() || !!aiCfg(id, 'aiBase'),
    async chain(req){ return [...new Set([pick(req.tier), pick('default')].filter(Boolean))]; },
    timeoutFor: req => req.timeoutMs || (req.tier === 'advanced' ? 60000 : 30000),
    async generate(req, model, outer){
      if(req.search) throw aiError('unsupported', name + ': no web search', { fatal: true });
      const T = req.turns ? aiTurns(req.turns) : { turns: [], lead: '' }, json = req.json !== false && !req.talk;   // Coaches 4.0: the chat as real turns; a talk answer is text, not JSON mode
      const prompt = T.lead + (json && !/json/i.test(req.prompt) ? req.prompt + '\nAnswer with the JSON object only.' : req.prompt);   // JSON mode: OpenAI refuses a request that never says "JSON"
      const content = [{ type: 'text', text: prompt }, ...[].concat(req.images || []).map(d => ({ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + d } }))];
      // OpenAI's thinking models (gpt-5…, o1/o3/o4…) are started with the settings they are known to want; any other model (Luna, Terra, whatever comes next) starts
      // with the classic ones and is corrected by sendAdaptive from what it answers.
      const think = id === 'openai' && /^(gpt-5(?!.*chat)|o\d)/i.test(model);
      const mk = mods => ({ model, messages: [...T.turns.map(x => ({ role: x.role, content: x.text })), { role: 'user', content: content.length === 1 ? prompt : content }],
        ...(think || mods.drop.temperature ? {} : { temperature: req.images && req.images.length || req.tier === 'advanced' ? 0 : 0.6 }),
        ...(think && !mods.drop.reasoning_effort ? { reasoning_effort: 'low' } : {}),   // a chat answer needs little thinking: faster, cheaper, not cut by the thinking
        ...(!json || mods.drop.response_format ? {} : { response_format: { type: 'json_object' } }),
        ...(req.maxTokens && !think ? { [mods.tok]: req.maxTokens } : {}) });
      const j = await sendAdaptive(id + '|' + model, { drop: {}, tok: id === 'openai' ? 'max_completion_tokens' : 'max_tokens' },
        mods => aiPost(url() + '/chat/completions', key() ? { Authorization: 'Bearer ' + key() } : {}, mk(mods), req.timeoutMs, outer));
      const text = String((((j.choices || [])[0] || {}).message || {}).content || ''), u = j.usage;
      return { text, usage: u && u.total_tokens != null ? { input: u.prompt_tokens ?? null, output: u.completion_tokens ?? null, total: u.total_tokens } : null };
    },
    // the models this key can use (GET /models: also proves the key, with no model guessed). Chat models only, newest-looking first.
    async listModels(k){ const r = await aiGet(url() + '/models', k ? { Authorization: 'Bearer ' + k } : {}); return chatModels(r.data); },
    async testKey(k){ const l = await this.listModels(k); this.found = l; return l.length; },
  };
}
// the list of models a key can use, for Settings › AI (pick instead of typing an ID)
async function aiGet(url, headers){
  let r, j = null;
  try{ r = await fetchT(url, { headers }, 12000); try{ j = await r.json(); }catch(e){} }
  catch(e){ throw aiError(e && e.name === 'AbortError' ? 'timeout' : 'network', (e && e.name === 'AbortError') ? t('timedOut') : (e && e.message) || 'network'); }
  if(!r.ok) throw aiHttpError(r.status, j && j.error && (j.error.message || j.error.type));
  return j || {};
}
const NOT_CHAT = /(embed|tts|whisper|audio|realtime|image|transcribe|moderation|dall-e|davinci|babbage|instruct|computer-use|search-preview|sora|omni-moderation|guard)/i;
function chatModels(rows){ return [...new Set((rows || []).map(m => m && m.id).filter(id => id && !NOT_CHAT.test(id)))].sort().reverse(); }
const OpenAIProvider = openAICompat('openai', 'OpenAI', 'https://api.openai.com/v1', { default: 'gpt-4o-mini', advanced: 'gpt-4o' });
const OpenRouterProvider = openAICompat('openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1', { default: 'openai/gpt-4o-mini', advanced: 'anthropic/claude-sonnet-5-5' });
// Anthropic (Claude) Messages API — the provider the app is built around (Haiku 5.5 by default, Sonnet 5.5 for the stronger tier).
// Straight from a browser it needs the "direct browser access" header; through the app's server (aiBase) it does not.
// Athlete Profile H1 (built around Haiku):
//   - req.cacheFrom: the prompt from that letter on is the same fixed instructions every time (the coaches' rules, tools, cards, charts). It goes in
//     `system` with a cache mark, so Claude reuses it at about a tenth of the price; the changing part (facts, today, the chat) is the user message.
//     Other providers get the very same text as one prompt, as before.
//     req.cacheMap (a later position): what follows it is a second cached block (the Athlete Tree's Map, the same during a chat).
//   - no temperature: Claude Haiku 5.5 / Sonnet 5.5 refuse any non-default value (HTTP 400).
//   - thinking is on by default and counts toward max_tokens, so room for it is added on top of the answer's own limit; the answer is read from the
//     text blocks only. req.effort ('low' | 'medium' | 'high') sets how much it thinks; unset = the model's default.
//   - a declined request (stop_reason "refusal") is a normal 200: it becomes a 'refused' error, never an empty answer.
//   - usage also counts the reused (cacheRead) and newly stored (cacheWrite) input tokens.
const CLAUDE_THINK_ROOM = 3000;
function claudeBody(req, model){
  const cut = req.cacheFrom > 0 && req.cacheFrom < String(req.prompt).length ? req.cacheFrom : 0, full = String(req.prompt);
  const map = cut && req.cacheMap > cut && req.cacheMap < full.length ? req.cacheMap : full.length, fixed = cut ? full.slice(cut, map).trim() : '', tail = cut ? full.slice(map).trim() : '', varying = cut ? full.slice(0, cut) : full;
  const T = req.turns ? aiTurns(req.turns) : { turns: [], lead: '' };
  const content = [...[].concat(req.images || []).map(d => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } })),
    { type: 'text', text: T.lead + varying + (req.json === false || req.talk ? '' : '\nAnswer with the JSON object only.') }];
  // Coaches 4.0: the chat so far as real turns (user / assistant), the newest one marked for the cache so the next message reuses it
  const turns = T.turns.map((x, i) => ({ role: x.role, content: [{ type: 'text', text: x.text, ...(i === T.turns.length - 1 ? { cache_control: { type: 'ephemeral' } } : {}) }] }));
  return { model, max_tokens: (req.maxTokens || 1500) + CLAUDE_THINK_ROOM,
    ...(fixed ? { system: [fixed, tail].filter(Boolean).map(x => ({ type: 'text', text: x, cache_control: { type: 'ephemeral' } })) } : {}),
    ...(req.effort ? { output_config: { effort: req.effort } } : {}),
    messages: [...turns, { role: 'user', content }] };
}
function claudeRead(j){
  if(j.stop_reason === 'refusal') throw aiError('other', 'refused', { refused: true });
  const text = (j.content || []).filter(c => c && c.type === 'text').map(c => c.text || '').join(''), u = j.usage;
  if(!text.trim() && j.stop_reason === 'max_tokens') throw aiError('bad_output', 'cut off');
  const cr = (u && u.cache_read_input_tokens) || 0, cw = (u && u.cache_creation_input_tokens) || 0;
  return { text, usage: u && u.input_tokens != null ? { input: u.input_tokens + cr + cw, output: u.output_tokens ?? null, total: u.input_tokens + cr + cw + (u.output_tokens || 0), cacheRead: cr, cacheWrite: cw } : null };
}
// Coaches 4.0: a Claude answer streamed (Server-Sent Events) so the coach's words appear while they are written. onText(all text so far) after
// each piece. Same errors as aiPost; the time limit covers the whole answer, not only the first byte. → the same object as a plain request.
async function claudeStream(url, headers, body, ms, outer, onText){
  const ctl = new AbortController(), stop = () => ctl.abort(), timer = setTimeout(stop, ms);
  if(outer){ if(outer.aborted) ctl.abort(); else outer.addEventListener('abort', stop); }
  const fail = e => { if(e && e.kind) return e; if(outer && outer.aborted) return aiError('cancelled', t('cancelled'));
    if(ctl.signal.aborted || (e && e.name === 'AbortError')) return aiError('timeout', t('timedOut')); return aiError('network', (e && e.message) || 'network'); };
  try{
    let r; try{ r = await fetchT(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ ...body, stream: true }) }, ms, ctl.signal); }catch(e){ throw fail(e); }
    if(!r.ok){ let j = null; try{ j = await r.json(); }catch(e){} const ra = r.headers && r.headers.get ? parseFloat(r.headers.get('retry-after')) : NaN;
      throw aiHttpError(r.status, j && j.error && (j.error.message || j.error.type), { retryAfterMs: ra > 0 ? ra * 1000 : null, ...(j && j.error && typeof j.error.code === 'string' ? { code: j.error.code } : {}) }); }
    let text = '', stopReason = null, usage = null, buf = '';
    const handle = ev => { const line = ev.split('\n').find(l => l.startsWith('data:')); if(!line) return; let d = null; try{ d = JSON.parse(line.slice(5).trim()); }catch(e){ return; } if(!d) return;
      if(d.type === 'message_start' && d.message) usage = { ...(d.message.usage || {}) };
      else if(d.type === 'content_block_delta' && d.delta && d.delta.type === 'text_delta'){ text += d.delta.text || ''; try{ onText(text); }catch(e){} }
      else if(d.type === 'message_delta'){ if(d.delta && d.delta.stop_reason) stopReason = d.delta.stop_reason; if(d.usage) usage = { ...(usage || {}), ...d.usage }; }
      else if(d.type === 'error'){ const k = d.error && d.error.type; throw aiError(k === 'overloaded_error' ? 'overloaded' : k === 'rate_limit_error' ? 'rate' : 'other', (d.error && d.error.message) || 'stream error'); } };
    if(r.body && r.body.getReader){ const rd = r.body.getReader(), dec = new TextDecoder();
      for(;;){ let x; try{ x = await rd.read(); }catch(e){ throw fail(e); } if(x.done) break;
        buf += dec.decode(x.value, { stream: true }).replace(/\r\n/g, '\n'); let i; while((i = buf.indexOf('\n\n')) >= 0){ const ev = buf.slice(0, i); buf = buf.slice(i + 2); handle(ev); } } }
    else { let all = ''; try{ all = await r.text(); }catch(e){ throw fail(e); } all.replace(/\r\n/g, '\n').split('\n\n').forEach(handle); }
    if(buf.trim()) handle(buf);
    return { content: [{ type: 'text', text }], stop_reason: stopReason, usage };
  }finally{ clearTimeout(timer); if(outer) outer.removeEventListener('abort', stop); }
}
const AnthropicProvider = (() => {
  const id = 'anthropic', key = () => aiCfg(id, 'aiKeys') || '', base = () => (aiCfg(id, 'aiBase') || 'https://api.anthropic.com').replace(/\/$/, '');
  const pick = tier => { const m = aiCfg(id, 'aiModels') || {}; return tier === 'advanced' ? m.advanced || 'claude-sonnet-5-5' : m.default || 'claude-haiku-5-5'; };
  const head = k => ({ ...(k ? { 'x-api-key': k } : {}), 'anthropic-version': '2023-06-01', ...(aiCfg(id, 'aiBase') ? {} : { 'anthropic-dangerous-direct-browser-access': 'true' }) });
  return {
    id, name: 'Anthropic Claude', implemented: true, capabilities: { vision: true, search: false, json: true, searchWithJson: false, usage: true, streaming: true, cache: true, turns: true, talk: true }, models: { default: 'claude-haiku-5-5', advanced: 'claude-sonnet-5-5' },
    ready: () => !!key() || !!aiCfg(id, 'aiBase'),
    async chain(req){ return [...new Set([pick(req.tier), pick('default')])]; },
    timeoutFor: req => req.timeoutMs || (req.tier === 'advanced' ? 60000 : 30000),
    async generate(req, model, outer){
      if(req.search) throw aiError('unsupported', 'Claude: no web search here', { fatal: true });
      if(typeof req.onText === 'function') return claudeRead(await claudeStream(base() + '/v1/messages', head(key()), claudeBody(req, model), req.timeoutMs, outer, req.onText));   // Coaches 4.0
      return claudeRead(await aiPost(base() + '/v1/messages', head(key()), claudeBody(req, model), req.timeoutMs, outer));
    },
    async listModels(k){ const r = await aiGet(base() + '/v1/models?limit=100', head(k)); return chatModels(r.data); },
    async testKey(k){ const l = await this.listModels(k); this.found = l; return l.length; },
  };
})();

// Shared AI: Claude through the Food Track server (js/platform/server.js), paid by the app's owner, with limits per person. Its "key" is the sign-in.
// The same requests and answers as Claude above; the server also hears which helper asks (x-job), never keeps what is asked.
const SharedProvider = (() => {
  // several photos: 1200 px each, a single one (a receipt, a label) as large as Claude looks at it. One that cannot be read goes as it is.
  const smaller = (b64, i, all) => Promise.resolve().then(() => shrink(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]), all.length > 1 ? 1200 : 1568, all.length > 1 ? .75 : .85)).catch(() => b64);
  const S0 = () => typeof Server !== 'undefined' ? Server : null, M = AnthropicProvider.models;
  return {
    id: 'shared', get name(){ return t('provShared'); }, implemented: true, capabilities: AnthropicProvider.capabilities, models: M,
    ready: () => !!(S0() && S0().sharedOk()), again: 1,   // everyday questions have only one model here: one more try when the server or Claude is busy for a moment
    async chain(req){ return [...new Set([req.tier === 'advanced' ? M.advanced : M.default, M.default])]; },
    timeoutFor: AnthropicProvider.timeoutFor,
    async generate(req, model, outer){
      if(req.search) throw aiError('unsupported', 'Shared AI: no web search', { fatal: true });
      if((req.images || []).reduce((n, x) => n + x.length, 0) > 1.2e6) req = { ...req, images: await Promise.all(req.images.map(smaller)) };   // the server has little working time for each question
      const from = Server.asking(), { base, key, head } = Server.ai, url = base() + '/v1/messages', h = { ...head(), 'x-api-key': key(), 'anthropic-version': '2023-06-01', ...(req.task ? { 'x-job': String(req.task).slice(0, 24) } : {}) };
      try{ return claudeRead(typeof req.onText === 'function' ? await claudeStream(url, h, claudeBody(req, model), req.timeoutMs, outer, req.onText) : await aiPost(url, h, claudeBody(req, model), req.timeoutMs, outer)); }
      catch(e){ throw Server.aiProblem(e, from); }
    },
    async listModels(){ return [M.default, M.advanced]; },
    async testKey(){ return 0; },
  };
})();

const AIProvider = (() => {
  const registry = { gemini: GeminiProvider, openai: OpenAIProvider, openrouter: OpenRouterProvider, anthropic: AnthropicProvider, shared: SharedProvider };
  // the provider in use: settings.provider. Athlete Profile H1: when nothing is picked yet, Claude (the app is built around Haiku); an older install that
  // only ever had a Gemini key keeps Gemini, so nothing stops working. Gemini stays for trying things out. Something unknown → Claude.
  const active = () => { const s = typeof settings !== 'undefined' ? settings : {};
    const id = s.provider || (s.geminiKey && !(s.aiKeys || {}).anthropic && !(s.aiBase || {}).anthropic ? 'gemini' : 'anthropic');
    return registry[id] || AnthropicProvider; };
  const sleep = (ms, outer) => new Promise((res, rej) => {
    if(outer && outer.aborted) return rej(aiError('cancelled', t('cancelled')));
    const id = setTimeout(() => { if(outer) outer.removeEventListener('abort', onAbort); res(); }, ms), onAbort = () => { clearTimeout(id); rej(aiError('cancelled', t('cancelled'))); };
    if(outer) outer.addEventListener('abort', onAbort, { once: true }); });
  const backoff = n => Math.min(2000, 400 * 2 ** n);   // 0.4 s, 0.8 s, 1.6 s, then 2 s at most
  const MIN_TRY = 3000;   // a try with less time left than this is not started: it would only time out
  const deadlineFor = req => req.deadlineMs || (req.tier === 'advanced' || req.search ? 120000 : 60000);

  // Food Coach 2.0 — quota cooldown: a model that answered 429 is skipped until the time the provider asked for (30 s when it did not say,
  // at most 10 min). When every model in the chain is cooling down, run() fails at once with kind 'rate' and .cooldown, without a network call,
  // so a message sent while the free quota is used up gets the offline answer in milliseconds instead of another minute of tries.
  const cool = {}, COOL_DEF = 30000, COOL_MAX = 600000;
  const coolKey = (p, m) => p.id + '|' + m;
  const cooling = (p, m) => (cool[coolKey(p, m)] || 0) > Date.now();
  function coolUntil(){ const n = Date.now(), v = Object.values(cool).filter(x => x > n); return v.length ? Math.min(...v) : 0; }
  // can a request be sent right now? { ok, why: 'nokey' | 'cooling' | 'unsupported', until }
  async function status(req){
    const p = active(); if(!p.implemented) return { ok: false, why: 'unsupported' };
    if(p.ready && !p.ready()) return { ok: false, why: 'nokey' };
    const ms = (await p.chain(req || {})).slice(0, (req && req.maxModels) || 99);
    return ms.length && ms.every(m => cooling(p, m)) ? { ok: false, why: 'cooling', until: coolUntil() } : { ok: true };
  }
  // the same request while it is still running (same dedupeKey) shares one answer instead of a second call
  const inflight = new Map();
  function run(req, opts){
    const k = req && req.dedupeKey; if(!k) return run1(req, opts);
    if(inflight.has(k)) return inflight.get(k);
    const pr = run1(req, opts); inflight.set(k, pr);
    const off = () => { if(inflight.get(k) === pr) inflight.delete(k); }; pr.then(off, off); return pr;
  }
  // Runs one normalized request: walks the model list (one try each, like before), retries are bounded, and every failure is normalized.
  // opts: { onTry(i, n, model), outer (AbortSignal) }.  Returns the normalized response; throws a normalized error (with the same user-facing texts as before).
  // req.maxModels (Food Coach 2.0): try at most this many models (a chat answer is not worth ten tries).
  async function run1(req, opts){
    opts = opts || {}; const outer = opts.outer, p = active(), t0 = Date.now(), maxRetry = Math.min(2, Math.max(0, req.retries | 0)), end = t0 + deadlineFor(req);
    const left = () => end - Date.now(), perTry = p.timeoutFor ? p.timeoutFor(req) : 30000;
    const trace = { provider: p.id, tier: req.tier || 'default', search: !!req.search, photo: !!(req.images && [].concat(req.images).length), task: req.task || '', ctx: req.ctx | 0, start: t0, tries: [], ok: false };
    const done = (res, err) => { trace.ms = Date.now() - t0; trace.ok = !err; trace.cancelled = !!(err && err.cancelled); trace.kind = err ? err.kind || 'other' : ''; try{ if(AIProvider.onDone) AIProvider.onDone(trace); }catch(e){} };
    try{
      if(!p.implemented) throw aiError('unsupported', p.name + ' is not built yet.', { fatal: true });
      if(p.ready && !p.ready()) throw aiError('auth', t('keyBad', { e: p.name }), { fatal: true, nokey: true });
      // a job the picked provider cannot do (web look-ups on OpenAI / OpenRouter / Claude here) stops before any network call, with its reason;
      // never handed to another provider
      const cap = p.capabilities || {};
      if(req.search && !cap.search) throw aiError('unsupported', t('aiErrNoSearch', { p: p.name }), { fatal: true, nosearch: true });
      if(req.images && [].concat(req.images).length && !cap.vision) throw aiError('unsupported', t('aiErrNoPhoto', { p: p.name }), { fatal: true, nophoto: true });
      const all = (await p.chain(req)).slice(0, req.maxModels || 99), models = all.filter(m => !cooling(p, m)); let last = null, waits = 0;
      if(all.length && !models.length){ trace.cooldown = true; throw aiError('rate', t('allBusy', { e: 'quota' }), { cooldown: true, until: coolUntil() }); }
      for(let i = 0; i < models.length; i++){
        if(outer && outer.aborted) throw aiError('cancelled', t('cancelled'));
        if(left() < MIN_TRY){ trace.deadline = true; break; }
        if(opts.onTry) opts.onTry(i + 1, models.length, models[i]);
        for(let again = 0; ; again++){
          if(again && left() < MIN_TRY){ trace.deadline = true; break; }
          const a = { model: models[i], t0: Date.now() };
          try{
            const g = await p.generate({ ...req, timeoutMs: Math.max(1000, Math.min(perTry, left())) }, models[i], outer); a.usage = g.usage || null;
            let json = null;
            if(req.talk && (p.capabilities || {}).talk){ json = aiTalk(g.text); if(json == null){ a.valid = false; throw aiError('bad_output', 'unreadable answer'); } a.valid = true; }   // Coaches 4.0
            else if(req.json !== false){ json = aiParseJSON(g.text);
              if(json == null && req.prose){ const p = aiProse(g.text); if(p) json = { reply: p, prose: true }; }   // A3: a coach's plain-text answer is kept
              if(json == null){ a.valid = false; throw aiError('bad_output', 'unreadable answer'); } a.valid = true; }
            a.ms = Date.now() - a.t0; a.ok = true; trace.tries.push(a);
            const res = { text: g.text, json, usage: g.usage || null, model: models[i], provider: p.id, ms: Date.now() - t0, tries: trace.tries.length };
            done(res); return res;
          }catch(e){
            a.ms = Date.now() - a.t0; a.ok = false; a.kind = e.kind || 'other'; trace.tries.push(a);
            if(e.fatal || e.cancelled) throw e;
            if(outer && outer.aborted) throw aiError('cancelled', t('cancelled'));
            last = e;
            if(a.kind === 'rate') cool[coolKey(p, models[i])] = Date.now() + Math.min(COOL_MAX, e.retryAfterMs || COOL_DEF);
            const k = AIKinds[a.kind] || {};
            if(k.wait && !(e.retryAfterMs > 5000)){ await sleep(Math.max(0, Math.min(backoff(waits++), left() - MIN_TRY)), outer); }   // busy or offline: a short pause helps whatever comes next (not after "quota used up for N s": waiting can't help)
            if(k.retry && again < Math.max(maxRetry, a.kind === 'overloaded' ? p.again | 0 : 0) && a.kind !== 'rate') continue;   // opt-in same-model retry (default off); never into a 429
            break;
          }
        }
      }
      if(trace.deadline) throw aiError('timeout', t('allBusy', { e: last ? last.message : t('timedOut') }), { deadline: true });
      throw aiError(last ? last.kind : 'other', t('allBusy', { e: last ? last.message : '?' }), last ? { ...(last.nomodel ? { nomodel: true } : {}), ...(last.refused ? { refused: true } : {}), status: last.status, why: last.message } : null);   // why = the provider's own short reason (Settings · Test The AI, and the chats when a request was turned down)   // keep why (a model that does not exist) for the plain message
    }catch(e){ if(!trace.ms) done(null, e); throw e; }
  }

  return { run, status, active, registry, onDone: null, aiParseJSON, aiTalk, aiTalkShown, aiTurns, coolReset: () => { Object.keys(cool).forEach(k => delete cool[k]); } };
})();
