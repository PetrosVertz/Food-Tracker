// The code reader, away from the screen so the camera picture never stutters. Used only by Phone.readCodes (js/platform/phone.js).
// Reads every shop barcode (EAN, UPC, GS1 DataBar, Code 128, case codes) and QR, Data Matrix, Aztec and PDF417. Nothing leaves the phone.
importScripts('vendor/zxing-reader.js');
const FORMATS = ['EANUPC', 'Code128', 'ITF14', 'DataBar', 'DataBarLtd', 'DataBarExp', 'AllMatrix'];
ZXingWASM.prepareZXingModule({ overrides: { locateFile: () => new URL('vendor/zxing-reader.wasm', self.location.href).href } });
// A picture out of focus (the phone too close to the pack): works backwards from the blur, a few small steps, until the bars stand apart again.
// s = how many pixels wide the blur is thought to be. Two box blurs stand in for the lens.
function unblur(img, s){
  const w = img.width, h = img.height, n = w * h, d = img.data, g = new Float32Array(n), r = Math.max(1, Math.round(s * 1.2)), a = new Float32Array(n), b = new Float32Array(n);
  for(let i = 0, j = 0; i < n; i++, j += 4) g[i] = d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11;
  const pass = (x, y, len, cnt, st, ln) => { const k = 1 / (2 * r + 1); for(let c = 0; c < cnt; c++){ const o = c * ln, end = o + (len - 1) * st; let sum = x[o] * (r + 1); for(let i = 1; i <= r; i++) sum += x[o + Math.min(i, len - 1) * st];
    for(let i = 0, p = o; i < len; i++, p += st){ y[p] = sum * k; sum += x[Math.min(end, p + (r + 1) * st)] - x[Math.max(o, p - r * st)]; } } };
  const f = g.slice();
  for(let it = 0; it < 9; it++){ pass(f, a, w, h, 1, w); pass(a, b, w, h, 1, w); pass(b, a, h, w, w, 1); pass(a, b, h, w, w, 1); for(let i = 0; i < n; i++){ const v = f[i] + (g[i] - b[i]) * 1.4; f[i] = v < 0 ? 0 : v > 255 ? 255 : v; } }
  for(let i = 0, j = 0; i < n; i++, j += 4) d[j] = d[j + 1] = d[j + 2] = f[i];
}
self.onmessage = async e => {
  const { id, img, blur } = e.data;
  try{
    if(blur) unblur(img, blur);
    const r = await ZXingWASM.readBarcodes(img, { formats: FORMATS, tryHarder: true, maxNumberOfSymbols: 8 });
    const pt = p => [p.x, p.y];
    self.postMessage({ id, hits: r.filter(x => x.isValid && x.text).map(x => ({ text: x.text, format: x.format, box: [pt(x.position.topLeft), pt(x.position.topRight), pt(x.position.bottomRight), pt(x.position.bottomLeft)] })) });
  }catch(err){ self.postMessage({ id, error: String(err && err.message || err) }); }
};
