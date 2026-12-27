/* ==========================================================================
   Recuadro para firmar con el dedo y recorte de foto carnet.
   Lo usan el formulario de inscripción y la plataforma.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI } = C, $ = U.$;
  async function crop(file, W, H) {
    const img = await U.loadImage(await U.compressImage(file, 1000)), r = Math.max(W / img.width, H / img.height);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.drawImage(img, (W - img.width * r) / 2, (H - img.height * r) / 2.4, img.width * r, img.height * r); return c.toDataURL('image/jpeg', 0.82);
  }
  function pad(cv, box, clear) {
    const x = cv.getContext('2d'); let dirty = false, last = null, w0 = 0;
    const hint = $('span', box);
    const size = () => {
      const r = cv.getBoundingClientRect(); if (!r.width || r.width === w0) return; const old = dirty ? cv.toDataURL() : null, d = window.devicePixelRatio || 1; w0 = r.width;
      cv.width = r.width * d; cv.height = r.height * d; x.scale(d, d); x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#17120d';
      if (old) U.loadImage(old).then(i => x.drawImage(i, 0, 0, r.width, r.height));
    };
    const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.onpointerdown = e => { last = pt(e); cv.setPointerCapture(e.pointerId); hint.style.display = 'none'; };
    cv.onpointermove = e => { if (!last) return; const p = pt(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; dirty = true; box.classList.remove('invalid'); };
    cv.onpointerup = cv.onpointercancel = () => { last = null; };
    clear.onclick = () => { x.clearRect(0, 0, cv.width, cv.height); dirty = false; hint.style.display = ''; };
    window.addEventListener('resize', U.debounce(size, 200));
    return {
      size, dirty: () => dirty,
      async poner(src) { const i = await U.loadImage(src), r = cv.getBoundingClientRect(); x.clearRect(0, 0, cv.width, cv.height); const k = Math.min(r.width * .8 / i.width, r.height * .7 / i.height); x.drawImage(i, (r.width - i.width * k) / 2, (r.height - i.height * k) / 2, i.width * k, i.height * k); dirty = true; hint.style.display = 'none'; box.classList.remove('invalid'); },
      data() { // recorta al trazo y ajusta a 4:1
        if (!dirty) return ''; const w = cv.width, h = cv.height, px = x.getImageData(0, 0, w, h).data; let a = w, b = h, c = 0, d = 0;
        for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (px[(j * w + i) * 4 + 3] > 10) { a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j); }
        if (c <= a && d <= b) return ''; const o = document.createElement('canvas'); o.width = 480; o.height = 130; const sw = c - a + 12, sh = d - b + 12, k = Math.min(480 / sw, 130 / sh);
        o.getContext('2d').drawImage(cv, a - 6, b - 6, sw, sh, (480 - sw * k) / 2, (130 - sh * k) / 2, sw * k, sh * k); return o.toDataURL('image/png');
      }
    };
  }
  UI.recorte = crop; UI.firmaPad = pad;
})();
