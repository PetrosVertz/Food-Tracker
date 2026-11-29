#!/usr/bin/env node
// Layout sandbox server (Refinement Patch 13, note #16). A tiny local-only static server for the repository.
// Run: node tools/layout-sandbox/serve.js [port]   then open the printed address. It only listens on this computer (127.0.0.1),
// so the sandbox page runs on its own origin (http://localhost:PORT) and can never touch the real app's saved data on GitHub Pages.
const fs = require('fs'), path = require('path'), http = require('http');
const root = path.join(__dirname, '..', '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if(!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('Not found'); }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
const want = process.argv[2] !== undefined ? +process.argv[2] : 8123;
srv.listen(want, '127.0.0.1', () => { const a = srv.address().port; console.log(`Layout sandbox: http://localhost:${a}/tools/layout-sandbox/\nCtrl+C to stop. Nothing here touches your real data.`); });
srv.on('error', e => { if(e.code === 'EADDRINUSE' && process.argv[2] === undefined) srv.listen(0, '127.0.0.1'); else throw e; });
