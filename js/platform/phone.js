// Phone features in one place: haptics, vibration, camera, code reader, keeping the screen on, sharing / saving files, clipboard.
// Food Track · Gym Buddy — the native app (Capacitor) swaps the inside of these functions for native plugins; callers never change.

const Phone = (() => {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let wake = null, awake = new Set(), ctx = null;

  // the code reader: the phone's own one when it has it (Android, very fast), and the app's own reader (js/scan-worker.js, works offline) everywhere
  const NAT = { ean_13: 'EAN13', ean_8: 'EAN8', upc_a: 'UPCA', upc_e: 'UPCE', code_128: 'Code128', itf: 'ITF14', qr_code: 'QRCode', data_matrix: 'DataMatrix', aztec: 'Aztec', pdf417: 'PDF417' };
  let natP = null, wk = null, wkJobs = new Map(), wkN = 0, wkIdle = 0;
  const native = () => natP || (natP = (async () => { try{ const sup = 'BarcodeDetector' in window ? await window.BarcodeDetector.getSupportedFormats() : [], f = Object.keys(NAT).filter(x => sup.includes(x));
    return f.includes('ean_13') && f.includes('qr_code') ? new window.BarcodeDetector({ formats: f }) : null; }catch(e){ return null; } })());
  const wkStop = err => { clearTimeout(wkIdle); if(wk) wk.terminate(); wk = null; const j = [...wkJobs.values()]; wkJobs.clear(); j.forEach(x => { clearTimeout(x.tm); x.rej(err || new Error('reader')); }); };
  function wkRead(img, blur){
    if(!wk){ wk = new Worker('js/scan-worker.js'); wk.onerror = e => { e.preventDefault && e.preventDefault(); wkStop(); };
      wk.onmessage = e => { const j = wkJobs.get(e.data.id); if(!j) return; wkJobs.delete(e.data.id); clearTimeout(j.tm); if(e.data.error) j.rej(new Error('reader')); else j.res(e.data.hits); }; }
    clearTimeout(wkIdle); wkIdle = setTimeout(() => { if(!wkJobs.size) wkStop(); }, 60000);   // a minute without scanning: its memory is given back
    return new Promise((res, rej) => { const id = ++wkN; wkJobs.set(id, { res, rej, tm: setTimeout(wkStop, 15000) }); wk.postMessage({ id, img, blur }, [img.data.buffer]); });
  }

  return {
    isIOS,
    // what the server's control room shows as the app version: 'web', 'ios' or 'android'
    platform(){ try{ return window.Capacitor && window.Capacitor.isNativePlatform() ? window.Capacitor.getPlatform() : 'web'; }catch(_){ return 'web'; } },
    // leaves for Google's own sign-in page; Google sends the person back to this address (js/platform/server.js finish()).
    // The native app opens the phone's own Google window here instead and hands its ID token to Server.signIn().
    goGoogle({ client, state, nonce }){ location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: client, redirect_uri: new URL('./', location.href.split(/[?#]/)[0]).href, response_type: 'id_token', scope: 'openid profile', prompt: 'select_account', state, nonce })); },
    // a light tap: Android vibrates; iPhone web apps can't vibrate, so a hidden iOS switch gives the tick
    haptic(){ try{ if(navigator.vibrate && !isIOS) navigator.vibrate(8); else { const l = document.getElementById('hapL'); if(l) l.click(); } }catch(_){} },
    vibrate(pattern){ try{ navigator.vibrate?.(pattern); }catch(_){} },

    // sounds made with Web Audio (no sound files). iPhone: Web Audio follows the silent switch, so a muted phone stays quiet.
    // Call unlockAudio() from a tap once (the browser only lets sound start after one); sound('bell') = boxing-ring bell, sound('done') = soft finish tone.
    unlockAudio(){ try{ if(!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if(ctx.state === 'suspended') ctx.resume(); }catch(_){} },
    sound(kind){
      try{ this.unlockAudio(); if(!ctx) return; const now = ctx.currentTime, out = ctx.createGain(); out.connect(ctx.destination);
        // one partial: starts at `at`, rings out over `len` seconds
        const tone = (f, at, peak, len, type) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(out);
          g.gain.setValueAtTime(.0001, now + at); g.gain.exponentialRampToValueAtTime(peak, now + at + .006); g.gain.exponentialRampToValueAtTime(.0001, now + at + len); o.start(now + at); o.stop(now + at + len + .05); };
        if(kind === 'bell'){   // two quick strikes of a metal bell: inharmonic partials, the higher ones die faster
          out.gain.value = .8;
          [0, .32].forEach(at => [[1, .34, 1.7], [2.76, .2, 1.1], [5.4, .1, .6], [8.93, .05, .35]].forEach(([k, pk, len]) => tone(660 * k, at, pk, len)));
        }else if(kind === 'done'){   // quiet, soft, rising: C – E – G – C, long gentle tails
          out.gain.value = .5;
          [[523.25, 0], [659.25, .14], [783.99, .28], [1046.5, .44]].forEach(([f, at], i) => { tone(f, at, .16, 1.6 + i * .15); tone(f * 2, at, .02, .9); });
        }
      }catch(_){}
    },

    // owner 2026-12-15: speech to text for the coach chats. canListen(): the phone can turn speech into text. listen(lang, onText, onEnd) starts it
    // (the phone asks for the microphone the first time) and returns stop(); onText(text, final) with all the words so far, onEnd(error or null) once.
    // owner 2026-12-16: it keeps listening until stop() — when the phone ends a round on its own (a pause, its own time limit) a new round starts and
    // the words carry on. It ends by itself only after listenIdle ms with no new words (onEnd('idle')), when the app goes to the background,
    // or on a real error (no permission, no microphone, no connection). The screen stays on while it listens.
    canListen: () => !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    listenIdle: 120000,
    listen(lang, onText, onEnd){ const R = window.SpeechRecognition || window.webkitSpeechRecognition;
      let r = null, err = null, done = false, want = true, idle = 0, fast = 0, t0 = 0, got = false, kept = '', round = '', last = '';
      const FATAL = /not-allowed|service-not-allowed|audio-capture|network|language-not-supported|bad-grammar/;
      const all = () => (kept + ' ' + round).replace(/\s+/g, ' ').trim();
      const end = e => { if(done) return; done = true; want = false; clearTimeout(idle); Phone.keepScreenOn(false, 'listen'); if(onEnd) onEnd(e); };
      const quiet = () => { clearTimeout(idle); idle = setTimeout(() => { if(done) return; want = false; err = 'idle'; try{ if(r) r.stop(); else end('idle'); }catch(_){ end('idle'); } }, Phone.listenIdle); };
      const go = () => { if(!want || done) return; err = null; got = false; round = ''; t0 = Date.now();
        try{ r = new R(); r.lang = lang; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
          r.onresult = e => { const fin = []; let live = '', ok = true;
            for(const x of e.results){ const s = ((x[0] && x[0].transcript) || '').trim(); if(!s) continue;
              if(x.isFinal){ const p = fin[fin.length - 1];   // some Android phones repeat the whole sentence so far as a new piece: keep the longer one
                if(p && s.toLowerCase().startsWith(p.toLowerCase())) fin[fin.length - 1] = s; else fin.push(s); }
              else { live += (live ? ' ' : '') + s; ok = false; } }
            round = fin.concat(live ? [live] : []).join(' '); got = true; fast = 0; const txt = all();
            if(txt !== last){ last = txt; quiet(); } onText(txt, ok); };
          r.onerror = e => { const x = (e && e.error) || 'error'; if(x !== 'no-speech' && x !== 'aborted') err = x; };
          r.onend = () => { r = null; kept = all(); round = ''; if(err === 'idle' || (err && FATAL.test(err))) return end(err);
            if(!want) return end(null); if(document.visibilityState === 'hidden') return end(null);
            if(!got && Date.now() - t0 < 400 && ++fast >= 5) return end(err || 'error');   // it keeps failing straight away: stop instead of looping
            setTimeout(go, 60); };
          r.start(); }
        catch(e){ r = null; setTimeout(() => end('unsupported'), 0); } };
      Phone.keepScreenOn(true, 'listen'); quiet(); go();
      return () => { want = false; try{ if(r) r.stop(); else end(null); }catch(_){ end(null); } }; },

    hasCamera: () => !!navigator.mediaDevices?.getUserMedia,
    // hi: as sharp as the camera allows (receipts), otherwise Full HD
    camera(hi){ return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: hi ? 3840 : 1920 }, height: { ideal: hi ? 2160 : 1080 } } }); },

    // every code in a picture (ImageData, handed over: don't use it afterwards) → [{ text, format, box: four corners }]
    // blur = the picture is out of focus by about this many pixels: sharpen it first
    async readCodes(img, blur){
      const nat = !blur && await native(); let out = [];
      if(nat) try{ out = (await nat.detect(img)).filter(r => r.rawValue).map(r => ({ text: r.rawValue, format: NAT[r.format] || r.format, box: (r.cornerPoints || []).map(p => [p.x, p.y]) })); }catch(e){}
      if(out.length) return out;   // the phone's own reader saw nothing: the app's reader looks too (it runs in the background)
      return wkRead(img, blur);
    },

    // who: several things can ask for the screen to stay on (the live workout, the coach mic); it is let go when none of them still wants it
    async keepScreenOn(on, who = 'main'){
      if(on) awake.add(who); else { awake.delete(who); if(awake.size) return; }
      try{ if(on){ if(!wake && navigator.wakeLock && document.visibilityState === 'visible'){ wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } }
        else if(wake){ const w = wake; wake = null; await w.release(); } }catch(e){ wake = null; }
    },

    // share a file (iPhone: share sheet → Files / iCloud Drive); falls back to a download. Throws AbortError if the person cancels.
    async shareFile(blob, name){
      const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
      if(navigator.canShare && navigator.canShare({ files: [file] })){ await navigator.share({ files: [file], title: name }); return 'shared'; }
      this.download(blob, name); return 'downloaded';
    },
    download(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
    // share text; false when there's no share sheet (the caller copies instead). Throws AbortError if cancelled.
    async shareText(title, text){ if(!navigator.share) return false; await navigator.share({ title, text }); return true; },
    async copy(text){
      try{ await navigator.clipboard.writeText(text); }
      catch(e){ const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(_){} ta.remove(); }
    },
    // 0.7.9: pick one photo. 'camera' opens the front camera, 'library' the photo library. Resolves to the File, or null when cancelled.
    pickPhoto(src){ return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if(src === 'camera') i.setAttribute('capture', 'user');
      i.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0'; document.body.appendChild(i);
      const done = f => { i.remove(); res(f || null); };
      i.addEventListener('change', () => done(i.files && i.files[0]), { once: true }); i.addEventListener('cancel', () => done(null), { once: true }); i.click(); }); },
    openUrl(url){ if(/^https?:/.test(url)) window.open(url, '_blank', 'noopener'); else location.href = url; },
  };
})();
