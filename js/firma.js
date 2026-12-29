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
    /* La otra opción: subir una foto de la firma hecha en papel */
    const up = document.createElement('label'); up.className = 'lnk sig-up'; up.innerHTML = '<input type="file" accept="image/*"><span>Subir foto de la firma</span>'; const inp = $('input', up);
    inp.onchange = async () => { const f = inp.files[0]; inp.value = ''; if (!f) return; try { const img = await limpiar(f); if (!img) return UI.toast('No se ve la firma. Usa papel blanco, tinta oscura y buena luz.', 'warn'); size(); await api.poner(img); } catch (e) { UI.toast('No se pudo leer la imagen', 'err'); } };
    clear.before(up);
    const api = {
      size, dirty: () => dirty,
      async poner(src) { const i = await U.loadImage(src), r = cv.getBoundingClientRect(); x.clearRect(0, 0, cv.width, cv.height); const k = Math.min(r.width * .8 / i.width, r.height * .7 / i.height); x.drawImage(i, (r.width - i.width * k) / 2, (r.height - i.height * k) / 2, i.width * k, i.height * k); dirty = true; hint.style.display = 'none'; box.classList.remove('invalid'); },
      data() { // recorta al trazo y ajusta a 4:1
        if (!dirty) return ''; const w = cv.width, h = cv.height, px = x.getImageData(0, 0, w, h).data; let a = w, b = h, c = 0, d = 0;
        for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (px[(j * w + i) * 4 + 3] > 10) { a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j); }
        if (c <= a && d <= b) return ''; const o = document.createElement('canvas'); o.width = 480; o.height = 130; const sw = c - a + 12, sh = d - b + 12, k = Math.min(480 / sw, 130 / sh);
        o.getContext('2d').drawImage(cv, a - 6, b - 6, sw, sh, (480 - sw * k) / 2, (130 - sh * k) / 2, sw * k, sh * k); return o.toDataURL('image/png');
      }
    };
    return api;
  }
  /* Quita el papel y las sombras: compara cada punto con el brillo de su alrededor y deja solo la tinta */
  async function limpiar(file) {
    const i = await U.loadImage(await U.compressImage(file, 1100, 'image/png')), W = i.width, H = i.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(i, 0, 0);
    const im = x.getImageData(0, 0, W, H), p = im.data, B = Math.max(12, Math.round(W / 28)), bw = Math.ceil(W / B), bh = Math.ceil(H / B), h = Array.from({ length: bw * bh }, () => []), lum = k => p[k] * .3 + p[k + 1] * .59 + p[k + 2] * .11;
    for (let j = 0; j < H; j += 2) for (let q = 0; q < W; q += 2) h[(j / B | 0) * bw + (q / B | 0)].push(lum((j * W + q) * 4)); const f = h.map(l => l.sort((a, b) => a - b)[l.length * .85 | 0] || 255);
    const papel = f.map((v, k) => { const X = k % bw, Y = k / bw | 0; let m = 0; for (let j = -1; j < 2; j++) for (let q = -1; q < 2; q++) if (X + q >= 0 && X + q < bw && Y + j >= 0 && Y + j < bh) m = Math.max(m, f[(Y + j) * bw + X + q]); return m; });
    let a = W, b = H, d = 0, e = 0, n = 0; for (let j = 0; j < H; j++) for (let q = 0; q < W; q++) { const k = (j * W + q) * 4, z = 1 - lum(k) / Math.max(60, papel[(j / B | 0) * bw + (q / B | 0)]), t = Math.max(0, Math.min(1, (z - .2) / .22)); p[k] = 23; p[k + 1] = 18; p[k + 2] = 13; p[k + 3] = t * 255; if (t > .6) { n++; a = Math.min(a, q); d = Math.max(d, q); b = Math.min(b, j); e = Math.max(e, j); } }
    if (n < 60 || n > W * H * .3) return ''; x.putImageData(im, 0, 0); const m = 8, o = document.createElement('canvas'); a = Math.max(0, a - m); b = Math.max(0, b - m); o.width = Math.min(W, d + m) - a; o.height = Math.min(H, e + m) - b; o.getContext('2d').drawImage(c, -a, -b); return o.toDataURL('image/png');
  }
  /* Recuadro completo. o: {guardada, nombre, sub, recordar}. valor(opcional) devuelve {img, guardar} o null */
  function caja(box, o) {
    let p = null, usa = !!o.guardada; const draw = () => {
      p = null; if (usa) { box.innerHTML = '<div class="fc-ok"><img src="' + o.guardada + '" alt="Firma guardada"><div><b>' + U.esc(o.nombre || '') + '</b><span>' + U.esc(o.sub || '') + '</span><button type="button" class="lnk">Usar otra firma</button></div></div>'; $('.lnk', box).onclick = () => { usa = false; draw(); }; return; }
      box.innerHTML = '<div class="sig"><canvas></canvas><span>Firma aquí con el dedo</span></div><div class="sig-ac"><button type="button" class="lnk">Borrar</button></div>' + (o.recordar ? '<label class="check mt-s"><input type="checkbox" data-rec checked><span>' + o.recordar + '</span></label>' : ''); p = pad($('canvas', box), $('.sig', box), $('button.lnk', box)); requestAnimationFrame(() => p && p.size());
    }; draw();
    return { valor(opcional) { if (usa) return { img: o.guardada }; const img = p.data(); if (!img) { if (!opcional) { $('.sig', box).classList.add('invalid'); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); UI.toast('Falta la firma', 'warn'); } return null; } const r = $('[data-rec]', box); return { img, guardar: !!r && r.checked }; } };
  }
  UI.firmaCaja = caja;
  UI.recorte = crop; UI.firmaPad = pad;
})();
