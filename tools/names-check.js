#!/usr/bin/env node
// Finds names the app uses but nobody defines (Engines 1.0 fix 1: a line swallowed by a comment left `was` undefined, so Undo crashed; no
// other check could see it). Reads every script of index.html as one shared global scope, the way the browser does.
// No package needed: it uses the JavaScript reader that comes inside Node. A name that is asked about with `typeof name` in the same file is a
// planned slot (athleteSleepRecords …) and is fine. It also finds code that a comment on the same line swallowed (three more were found that way).   Run:  node --expose-internals tools/names-check.js      (tools/check.js runs it)
const fs = require('fs'), path = require('path');
let acorn, walk; try { acorn = require('internal/deps/acorn/acorn/dist/acorn'); walk = require('internal/deps/acorn/acorn-walk/dist/walk'); } catch (e) { console.log('SKIP this Node has no built-in reader'); process.exit(0); }
const root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
// what the browser and the language give for free (only the ones the app uses)
const FREE = new Set(('window document navigator location history localStorage sessionStorage indexedDB caches crypto performance screen matchMedia getComputedStyle requestAnimationFrame '
  + 'cancelAnimationFrame requestIdleCallback cancelIdleCallback setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone fetch alert confirm prompt addEventListener removeEventListener '
  + 'dispatchEvent scrollTo scrollBy innerWidth innerHeight devicePixelRatio visualViewport isSecureContext self globalThis console atob btoa escape unescape encodeURIComponent decodeURIComponent encodeURI decodeURI '
  + 'isFinite isNaN parseInt parseFloat undefined NaN Infinity Object Array String Number Boolean Symbol BigInt Math Date JSON RegExp Error TypeError RangeError SyntaxError Promise Map Set WeakMap WeakSet WeakRef Proxy Reflect Intl '
  + 'ArrayBuffer DataView Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array Float32Array Float64Array TextEncoder TextDecoder URL URLSearchParams Blob File FileReader FormData Headers Request Response '
  + 'AbortController AbortSignal Event CustomEvent MouseEvent PointerEvent TouchEvent KeyboardEvent InputEvent DOMParser DOMRect DOMMatrix DOMException XMLSerializer Node NodeFilter Element HTMLElement SVGElement HTMLInputElement Image Audio '
  + 'AudioContext OfflineAudioContext MediaRecorder MediaStream MutationObserver ResizeObserver IntersectionObserver PerformanceObserver Notification ServiceWorkerRegistration Worker MessageChannel BroadcastChannel '
  + 'IDBKeyRange CompressionStream DecompressionStream ReadableStream Storage CSS createImageBitmap OffscreenCanvas Path2D ImageData SpeechRecognition webkitSpeechRecognition SpeechSynthesisUtterance speechSynthesis BarcodeDetector DOMMatrixReadOnly HTMLSelectElement eval qrcode module exports define arguments').split(' '));
const files = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => fs.existsSync(path.join(root, f)) && !/qrcode/.test(f));
const names = (p, out) => { if (!p) return out; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => names(q.value || q.argument, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(q => names(q, out)); else if (p.type === 'AssignmentPattern') names(p.left, out); else if (p.type === 'RestElement') names(p.argument, out); return out; };
const isFn = n => /Function/.test(n.type);
// the names a scope declares: var goes up to the function, let / const / class / function stay in their block
function declare(node) { const s = new Set();
  const vars = n => walk.simple(n, { VariableDeclaration(v) { if (v.kind === 'var') v.declarations.forEach(d => names(d.id, []).forEach(x => s.add(x))); } }, { ...walk.base, Function() {} });
  if (isFn(node)) { node.params.forEach(p => names(p, []).forEach(x => s.add(x))); if (node.id) s.add(node.id.name); s.add('arguments'); vars(node.body); }
  if (node.type === 'Program') vars(node);
  const body = node.type === 'SwitchStatement' ? node.cases.flatMap(c => c.consequent) : Array.isArray(node.body) ? node.body : [];
  body.forEach(b => { if (b.type === 'VariableDeclaration') b.declarations.forEach(d => names(d.id, []).forEach(x => s.add(x))); else if ((b.type === 'FunctionDeclaration' || b.type === 'ClassDeclaration') && b.id) s.add(b.id.name); });
  if (/^For/.test(node.type)) { const v = node.init || node.left; if (v && v.type === 'VariableDeclaration') v.declarations.forEach(d => names(d.id, []).forEach(x => s.add(x))); }
  if (node.type === 'CatchClause' && node.param) names(node.param, []).forEach(x => s.add(x));
  if (node.type === 'ClassExpression' && node.id) s.add(node.id.name);
  return s; }
const asts = files.map(f => ({ f, src: read(f) })).map(x => ({ ...x, ast: acorn.parse(x.src, { ecmaVersion: 'latest', locations: true }) }));
const top = new Set(); asts.forEach(({ ast, src }) => { declare(ast).forEach(n => top.add(n)); for (const m of src.matchAll(/(?:window|self|globalThis)\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) top.add(m[1]); });
const bad = [];
// the same top-level name in two files, or a function written twice in one: the last one silently wins and the first one's callers get the wrong code
// (Dec 2026: the Light Week switch was drawn instead of the foods in Log Food; the Shop's packs wheel drew the gym's tools wheel for 11 days)
{ const at = new Map(); asts.forEach(({ f, ast }) => ast.body.forEach(b => { const l = b.type === 'VariableDeclaration' ? b.declarations.flatMap(d => names(d.id, [])) : (b.type === 'FunctionDeclaration' || b.type === 'ClassDeclaration') && b.id ? [b.id.name] : [];
  l.forEach(n => { const was = at.get(n); if (was) bad.push(`${f}:${b.loc.start.line} ${n} is already the name of something in ${was}`); else at.set(n, `${f}:${b.loc.start.line}`); }); })); }
asts.forEach(({ f, src, ast }) => { const slots = new Set([...src.matchAll(/typeof\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1])), cache = new Map();
  const use = (n, anc) => { const name = n.name; if (top.has(name) || FREE.has(name) || slots.has(name)) return;
    for (let i = anc.length - 1; i >= 0; i--) { const a = anc[i]; if (!cache.has(a)) cache.set(a, declare(a)); if (cache.get(a).has(name)) return; }
    bad.push(`${f}:${n.loc.start.line} ${name}`); };
  walk.fullAncestor(ast, (n, anc, _s) => { if (n.type === 'Identifier') use(n, Array.isArray(anc) ? anc : _s); }); });
// code swallowed by the comment in front of it: a comment after code on the same line that ends in a statement ("… (old note) saveDays();")
asts.forEach(({ f, src }) => acorn.parse(src, { ecmaVersion: 'latest', onComment(block, text, start){ if (block) return; const from = src.lastIndexOf('\n', start) + 1; if (!src.slice(from, start).trim()) return;
  if (/(?:^|[)\s.])(?:(?:const|let|var)\s+[\w$]+\s*=[^;]*|(?:delete|return)\s[^;]*|[\w$]+(?:\([^()]*\))?(?:\.[\w$]+)*\([^()]*\))\s*;\s*$/.test(text)) bad.push(`${f}:${src.slice(0, start).split('\n').length} code inside a comment: …${text.slice(-60)}`); } }));
console.log(bad.length ? 'BAD ' + [...new Set(bad)].join('\nBAD ') : `OK ${files.length} files, ${top.size} shared names`);
process.exit(bad.length ? 1 : 0);
