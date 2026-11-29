#!/usr/bin/env node
// Builds ONE self-contained file (tools/layout-sandbox/standalone.html) from the real app: for every phone size x screen state x language it
// photographs the real active-workout window (html + all app css) and packs it with the sandbox editor, so the mock-up opens anywhere,
// with no server and no saved data involved. Run: node tools/layout-sandbox/build-standalone.js
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..', '..');
const pw = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'sandbox.js'), 'utf8');
const m = src.match(/const DEVICES = \[([\s\S]*?)\n  \];/), s2 = src.match(/const SCEN = \[([\s\S]*?)\n  \];/);
const DEVICES = eval('[' + m[1] + ']'), SC_IDS = ['multi', 'all', 'uni', 'rest', 'hold', 'long'];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
(async () => {
  const port = srv.address().port, browser = await pw.chromium.launch(), frags = {}; let head = null;
  // scene data lives in sandbox.js; evaluate it inside the sandbox page itself so there is one source of truth
  const host = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  await host.goto(`http://localhost:${port}/tools/layout-sandbox/`);
  const css = ['base', 'glass', 'motion', 'layout', 'workout', 'theme', 'achievements'].map(n => fs.readFileSync(path.join(root, 'css', n + '.css'), 'utf8')).join('\n');
  for(const lang of ['en', 'el']) for(let di = 0; di < DEVICES.length; di++) for(const sc of SC_IDS){
    const d = DEVICES[di];
    await host.evaluate(async ([sid, i, lg]) => { const B = window.__sbx; document.getElementById('lang').value = lg; document.getElementById('lang').onchange(); }, [sc, di, lang]);
    // drive the sandbox itself: pick device + scene, wait until the real screen is drawn
    await host.selectOption('#dev', String(di)); await host.selectOption('#zoom', '1');
    await host.click(`#scen button[data-s="${sc}"]`);
    await host.waitForFunction(() => { const s = window.__sbx.S; return s.phase === 3 && s.doc && s.doc.querySelector('#ovSession.open [data-lk]'); }, null, { timeout: 20000 });
    await host.waitForTimeout(900);
    const r = await host.evaluate(() => { const d = window.__sbx.S.doc, w = window.__sbx.S.win, ov = d.getElementById('ovSession').cloneNode(true);
      ov.querySelectorAll('[data-lk],[data-lks],[data-lki],[data-ll],[data-mod]').forEach(e => ['data-lk', 'data-lks', 'data-lki', 'data-ll', 'data-mod'].forEach(a => e.removeAttribute(a)));
      ov.querySelectorAll('[style]').forEach(e => { e.style.removeProperty('translate'); e.style.removeProperty('scale'); e.style.removeProperty('transform-origin'); if(!e.getAttribute('style').trim()) e.removeAttribute('style'); });
      const at = el => [...el.attributes].map(a => `${a.name}="${a.value.replace(/"/g, '&quot;')}"`).join(' ');
      const dyn = [...d.head.querySelectorAll('style')].filter(s => s.id !== 'sbx-style').map(s => s.textContent).join('\\n');
      // other overlays are not needed: the page keeps only the active-workout window
      return { html: ov.outerHTML, ha: at(d.documentElement).replace(/class="[^"]*"/, c => c.replace(/\bsbx-[a-z]+\b/g, '')).replace(/data-sbx="[^"]*"/, ''), ba: at(d.body), dyn }; });
    frags[`${lang}|${di}|${sc}`] = r.html; if(!head) head = { ha: r.ha, ba: r.ba, dyn: r.dyn };
    process.stdout.write('.');
  }
  await browser.close(); srv.close();
  const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const data = { head, css, frags };
  const out = page.replace('<script src="sandbox.js"></script>', () => '<script>window.__STATIC = ' + JSON.stringify(data).replace(/<\//g, '<\\/') + ';</script>\n<script>' + src.replace(/<\/script/g, '<\\/script') + '</script>');
  fs.writeFileSync(path.join(__dirname, 'standalone.html'), out); console.log('\nstandalone.html', Math.round(out.length / 1024) + ' KB, ' + Object.keys(frags).length + ' screens');
})();
