(() => {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  document.addEventListener('touchend', () => ctx.resume());
  window.alarm = () => {
    ctx.resume();
    const o = ctx.createOscillator();
    o.type = 'square'; o.frequency.value = 1800; o.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.7);
  };
  // Custom sounds go in IndexedDB so they never fill the storage used by pending scans.
  const db = new Promise((ok, fail) => {
    const r = indexedDB.open('jard', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sounds');
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
  });
  const run = async (mode, op) => {
    const tx = (await db).transaction('sounds', mode), req = op(tx.objectStore('sounds'));
    return new Promise((ok, fail) => { tx.oncomplete = () => ok(req.result); tx.onerror = () => fail(tx.error); });
  };
  window.play = async k => {
    if (!k) return;
    try {
      const data = await run('readonly', s => s.get(k));
      if (!data) return;
      const src = ctx.createBufferSource();
      src.buffer = await new Promise((ok, fail) => ctx.decodeAudioData(data.slice(0), ok, fail));
      src.connect(ctx.destination); src.start();
    } catch (e) { /* unsupported sound */ }
  };
  window.setSound = async (el, k) => {
    const file = el.files[0];
    if (!file) return;
    if (file.size > 1e6) return toast('اختار صوت أصغر من 1 ميجا');
    try {
      const data = await file.arrayBuffer();
      await run('readwrite', s => s.put(data, k));
      window.play(k);
    } catch (e) { toast('الصوت ما اتحفظش'); }
  };
  const css = document.createElement('style');
  css.textContent = 'body{padding-top:calc(16px + env(safe-area-inset-top));padding-bottom:calc(92px + env(safe-area-inset-bottom))}'
    + '.nav{padding-bottom:calc(10px + env(safe-area-inset-bottom))}#toast{top:calc(14px + env(safe-area-inset-top))}'
    + '#net{bottom:calc(74px + env(safe-area-inset-bottom))!important}';
  document.head.appendChild(css);
})();

// Camera scanner: ZXing (WebAssembly) reading full-resolution video, which iPhone needs for 1D barcodes.
(() => {
  const api = window.BarcodeDetectionAPI;
  api.prepareZXingModule({ overrides: { locateFile: (p, prefix) => p.endsWith('.wasm') ? 'zxing_reader.wasm' : prefix + p } });
  const detector = new api.BarcodeDetector();
  let stream = null, starting = false, run = 0, last = '', lastAt = 0;
  const stop = () => {
    run++; starting = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    const box = document.getElementById('cam');
    if (box) box.innerHTML = '';
  };
  window.stopCam = async () => stop();
  window.camera = async () => {
    if (stream || starting) return stop();
    starting = true;
    const mine = ++run;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (mine !== run) return s.getTracks().forEach(t => t.stop());
      stream = s; starting = false;
      const video = document.createElement('video');
      video.muted = true; video.setAttribute('playsinline', ''); video.style.width = '100%';
      video.srcObject = s;
      document.getElementById('cam').replaceChildren(video);
      await video.play();
      while (mine === run && video.isConnected) {
        const found = await detector.detect(video).catch(e => { toast('قارئ الباركود: ' + e.message); return []; });
        if (mine !== run) break;
        if (found.length) {
          const text = found[0].rawValue, now = Date.now(), same = text === last && now - lastAt < 2500;
          last = text; lastAt = now;
          if (!same) { document.getElementById('code').value = text; send(); }
        }
        await new Promise(ok => setTimeout(ok, 150));
      }
      if (mine === run) stop();
    } catch (e) {
      stop();
      toast('مش قادر افتح الكاميرا: ' + e.name);
    }
  };
})();
