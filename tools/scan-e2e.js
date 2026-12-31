#!/usr/bin/env node
// The barcode and QR reader for phones without their own (iPhone): the copy inside the app (js/vendor/barcode) reads real pictures, and nothing is asked from another website.
// Run: node tools/scan-e2e.js
const fs = require('fs'), path = require('path'), http = require('http'), pw = require('playwright');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
let fails = 0; const ok = (c, m, got) => { if(c) console.log('ok   ' + m); else { fails++; console.log('FAIL ' + m + (got === undefined ? '' : '  got ' + JSON.stringify(got).slice(0, 400))); } };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
(async () => {
  const url = `http://localhost:${srv.address().port}/`, b = await pw.chromium.launch(), cx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await cx.newPage(), out = [];
  await cx.route(u => !u.href.startsWith(url) && /^http/.test(u.protocol), r => { out.push(r.request().url()); return r.abort(); });
  await cx.addInitScript(() => { delete window.BarcodeDetector; });
  try{
    await p.goto(url); await p.waitForTimeout(500); out.length = 0;
    const draw = () => p.evaluate(async () => {
      const page = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#000'; f(x); return c; };
      // a QR code of a shared workout's length
      const text = 'https://example.com/#wk=' + 'Ab3'.repeat(40), q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(), k = 6;
      const qr = page((n + 8) * k, (n + 8) * k, x => { for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r, c)) x.fillRect((c + 4) * k, (r + 4) * k, k, k); });
      // an EAN-13 barcode, as on a product
      const code = '4006381333931', L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'], not = s => s.replace(/./g, d => 1 - d), rev = s => [...s].reverse().join('');
      const bits = '101' + [...code.slice(1, 7)].map((d, i) => P[code[0]][i] === 'L' ? L[d] : rev(not(L[d]))).join('') + '01010' + [...code.slice(7)].map(d => not(L[d])).join('') + '101';
      const bar = page((95 + 22) * 3, 160, x => [...bits].forEach((d, i) => { if(d === '1') x.fillRect((i + 11) * 3, 20, 3, 120); }));
      const t0 = performance.now(), a = await (await Phone.qrReader()).detect(qr), c = await (await Phone.barcodeReader()).detect(bar);
      return { qr: a.map(x => x.rawValue).join() === text, bar: c.map(x => x.rawValue + ' ' + x.format).join(), ms: Math.round(performance.now() - t0) }; });
    const r = await draw(); ok(r.qr, 'a QR code is read by the copy in the app', r); ok(r.bar === '4006381333931 ean_13', 'a product barcode is read by the copy in the app', r);
    ok(!out.length, 'no other website is asked for the reader', out);
    // kept after the first use: works without a connection
    await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });   // the app itself does this only on https
    await p.reload(); await p.waitForTimeout(600); await draw(); await p.waitForTimeout(400); await cx.setOffline(true); srv.closeAllConnections(); srv.close(); await p.reload(); await p.waitForTimeout(600);
    const off = await draw().catch(e => String(e.message).slice(0, 200)); ok(off.qr === true && off.bar === '4006381333931 ean_13', 'after the first use it works without a connection', off);
  }catch(e){ ok(false, 'the test ran to the end: ' + String(e.message).slice(0, 400)); }
  await b.close(); srv.close(); console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})();
