#!/usr/bin/env node
// What a scanned code means (js/scan.js Scan.parse): barcodes and their check digits, UPC-E, case codes, GS1, links, Wi-Fi, contacts, the app's own codes.
// Reading real pictures is tools/scan-e2e.js.   Run: node tools/scan-test.js   (exit 1 = a check failed)
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../js/scan.js'), 'utf8'), food = fs.readFileSync(path.join(__dirname, '../js/food.js'), 'utf8');
const ctx = vm.createContext({ console, URL, document: { createElement: () => ({}) } });
vm.runInContext(src + '\nthis.P = Scan.parse;', ctx);
vm.runInContext(food.slice(food.indexOf('const codeKey ='), food.indexOf('const foodByCode =')) + '\nthis.same = sameCode;', ctx);
const P = ctx.P; let bad = 0;
const eq = (got, want, m) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) console.log('ok   ' + m); else { bad++; console.log(`FAIL ${m}: ${g} instead of ${w}`); } };
const code = (t, f) => { const p = P(t, f); return p.k === 'gtin' ? p.code : p.k; };
eq(code('5201054015223'), '5201054015223', 'EAN-13'); eq(code('20005825'), '20005825', 'EAN-8');
eq(code('5201054015224'), 'text', 'a wrong check digit is not a product'); eq(code('123456'), 'text', 'a short number is not a product');
eq(code('012345678905'), '0012345678905', 'UPC-A gets its leading 0'); eq(code('01234565', 'UPCE'), '0012345000065', 'UPC-E becomes the full number');
eq(code('15201054015220'), '5201054015223', 'a case code becomes the pack inside'); eq(P('15201054015220').box, true, 'and is known to be a case'); eq(code('05201054015223'), '5201054015223', '14 digits with a 0 in front');
eq(code('00000020005825'), '20005825', 'a short code padded to 14');
eq(code('(01)05201054015223(17)271231(10)AB'), '5201054015223', 'GS1 with brackets'); eq(code('0105201054015223172712311\u001d10AB'), '5201054015223', 'GS1 without brackets');
eq(code('https://id.gs1.org/01/05201054015223/10/AB'), '5201054015223', 'GS1 web link'); eq(code('https://world.openfoodfacts.org/product/5201054015223/x'), '5201054015223', 'Open Food Facts link');
eq(P('https://www.example.com/a?b=1'), { k: 'link', url: 'https://www.example.com/a?b=1', host: 'example.com' }, 'a link names its site'); eq(P('https://bank.gr@evil.example/x').host, 'evil.example', 'the real site of a trick link'); eq(P('www.example.gr').url, 'https://www.example.gr/', 'www without https');
eq(P('javascript:alert(1)').k, 'text', 'a script is only text');
eq(P('WIFI:T:WPA;S:My\\;Home;P:pa\\:ss\\\\1;;'), { k: 'wifi', name: 'My;Home', pass: 'pa:ss\\1' }, 'Wi-Fi with special signs'); eq(P('WIFI:S:Cafe;T:nopass;;').pass, '', 'open Wi-Fi');
eq(P('BEGIN:VCARD\nVERSION:3.0\nN:Doe;Ann\nFN:Ann Doe\nTEL;TYPE=CELL:+30 210\nEMAIL:a@b.gr\nEND:VCARD'), { k: 'contact', name: 'Ann Doe', tel: '+30 210', mail: 'a@b.gr' }, 'contact card'); eq(P('MECARD:N:Doe,Ann;TEL:210;;').name, 'Ann Doe', 'short contact card'); eq(P('tel:2101234567').tel, '2101234567', 'phone number');
eq(P('otpauth://totp/x?secret=ABC'), { k: 'secret' }, 'a sign-in secret is never passed on');
eq(P('GB1~push~A~x').k, 'workout', 'workout code'); eq(P('GX1~a').k, 'exercise', 'exercise code'); eq(P('FT1~anna.lifts~AB12C'), { k: 'friend', text: 'FT1~anna.lifts~AB12C' }, 'friend code'); eq(P('hello').k, 'text', 'plain text'); eq(P('').k, 'text', 'nothing');
eq([ctx.same('012345678905', '0012345678905'), ctx.same('5201054015223', '5201054015223'), ctx.same('5201054015223', '5201054015230'), ctx.same(null, null)], [true, true, false, false], 'the same barcode with more or fewer zeros');
console.log(bad ? `${bad} check(s) failed` : 'All checks passed'); process.exit(bad ? 1 : 0);
