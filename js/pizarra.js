/* ==========================================================================
   Pizarra: dibuja un ejercicio en SVG, lo anima paso a paso y permite crear
   los propios. App.pizarra.svg (quieta), .ver (con controles), .editar, .png
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App, P = window.PLAN; const { U } = C; const $ = U.$, $$ = U.$$, esc = U.esc;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches, W = 1000, H = 600, f1 = n => Math.round(n * 10) / 10;

  /* ── Lectura del ejercicio ── */
  const fichas = e => typeof e.fichas === 'string' ? e.fichas.split(';').map(x => { const [id, k, X, Y, n] = x.trim().split(' '); return { id, k, x: +X, y: +Y, n }; }) : Object.values(e.fichas || {}).map(x => Object.assign({}, x));
  const pasosDe = e => Object.values(e.pasos || {}).map(p => Array.isArray(p) ? { t: p[0], m: p[1], z: p[2] } : p);
  /* Recorre los pasos y calcula de dónde sale y a dónde llega cada movimiento */
  function trama(e) {
    const F = fichas(e), pos = {}; F.forEach(f => { pos[f.id] = [f.x, f.y]; }); const bola = (F.find(f => f.k === 'b') || {}).id;
    const pasos = pasosDe(e).map(p => ({ t: p.t, z: p.z, l: String(p.m || '').split(';').filter(Boolean).map(s => {
      const [tipo, resto] = s.split(':'), [q, dest] = resto.split('>'), [de, bb] = q.trim().split('/'); let pts = dest.trim().split(' ').map(d => d.includes(',') ? d.split(',').map(Number) : pos[d] || [500, 300]); const aFicha = !dest.includes(',');
      const quien = tipo === 'p' ? (pos[de] && (F.find(f => f.id === de) || {}).k === 'b' ? de : bola) : de, ini = pos[quien] || [500, 300]; return { tipo, quien, bola: tipo === 'd' ? bb || bola : null, aFicha: aFicha && tipo === 'p', ini: ini.slice(), pts };
    }) }));
    /* Posiciones en orden: los destinos que son fichas usan dónde está la ficha en ese paso */
    const act = {}; F.forEach(f => { act[f.id] = [f.x, f.y]; });
    pasosDe(e).forEach((p, i) => { const L = pasos[i].l, fin = {}; String(p.m || '').split(';').filter(Boolean).forEach((s, j) => { const m = L[j], d = s.split('>')[1].trim(); m.ini = (act[m.quien] || [500, 300]).slice(); if (m.tipo === 'p' && !d.includes(',')) { const c = act[d] || [500, 300], mv = L.find(x => x.quien === d && x.tipo !== 'p'), b = mv ? mv.pts[mv.pts.length - 1] : c, dx = b[0] - m.ini[0], dy = b[1] - m.ini[1], k = Math.hypot(dx, dy) || 1; m.pts = [[b[0] - dx / k * 23, b[1] - dy / k * 23]]; } const u = m.pts[m.pts.length - 1]; fin[m.quien] = u; if (m.bola) { const v = m.pts.length > 1 ? m.pts[m.pts.length - 2] : m.ini, dx = u[0] - v[0], dy = u[1] - v[1], k = Math.hypot(dx, dy) || 1; fin[m.bola] = [u[0] + dx / k * 23, u[1] + dy / k * 23]; } }); Object.assign(act, fin); });
    return { F, pasos, fin: act };
  }
  /* Curva suave que pasa por los puntos */
  function camino(ini, pts) { const l = [ini].concat(pts); if (l.length === 2) return 'M' + l[0].map(f1) + ' L' + l[1].map(f1); let d = 'M' + l[0].map(f1); for (let i = 0; i < l.length - 1; i++) { const a = l[i - 1] || l[i], b = l[i], c = l[i + 1], e = l[i + 2] || c; d += ' C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(f1); } return d; }

  /* ── Dibujo ── */
  const L = 'fill="none" stroke="#fff" stroke-width="3"';
  function campo(e, z) {
    let s = ''; for (let i = 0; i < 10; i++) s += '<rect x="' + i * 100 + '" width="101" height="600" fill="' + (i % 2 ? '#3b8a3a' : '#429541') + '"/>'; const c = e.campo || 'libre';
    if (c === 'zonas') P.ZONAS.forEach((k, i) => { const f = P.FOCOS[k], x = 30 + i * 235; s += '<g class="pz-z" data-z="' + i + '"><rect x="' + x + '" y="30" width="235" height="540" fill="' + f.c + '" opacity="' + (z === i ? .95 : .84) + '"/><rect x="' + (x + 22) + '" y="46" width="191" height="50" rx="10" fill="#17120d" opacity=".82"/><text x="' + (x + 117) + '" y="67" class="pz-t" font-size="17" font-weight="700">' + f.t.toUpperCase() + '</text><text x="' + (x + 117) + '" y="87" class="pz-t" font-size="16">' + f.s + '</text></g>'; });
    if (c === 'cancha' || c === 'zonas') s += '<g ' + L + ' opacity=".9"><rect x="30" y="30" width="940" height="540"/><path d="M500 30V570"/><circle cx="500" cy="300" r="78"/><rect x="30" y="140" width="140" height="320"/><rect x="830" y="140" width="140" height="320"/><rect x="30" y="220" width="50" height="160"/><rect x="920" y="220" width="50" height="160"/><path d="M170 240a78 78 0 0 1 0 120M830 240a78 78 0 0 0 0 120"/><path d="M30 262H10V338H30M970 262H990V338H970"/></g>';
    if (c === 'mini') s += '<g ' + L + ' opacity=".9"><rect x="75" y="50" width="850" height="500"/><path d="M500 50V550"/><circle cx="500" cy="300" r="60"/><path d="M75 235H48V365H75M925 235H952V365H925"/></g>';
    if (c === 'libre') s += '<rect x="20" y="20" width="960" height="560" ' + L + ' stroke-dasharray="14 12" opacity=".45"/>';
    Object.values(e.fondo || {}).forEach(f => { s += f[0] === 'p' ? '<polygon points="' + f[1] + '" fill="#fff" opacity=".16"/>' : '<circle cx="' + f[1] + '" cy="' + f[2] + '" r="' + f[3] + '" fill="#fff" opacity=".16"/>'; }); return s;
  }
  const FIG = {
    a: f => '<circle r="21" fill="#0f2f63"/><circle r="18.500" fill="#1d62c9" stroke="#fff" stroke-width="3"/>' + (f.n ? '<text y="6.5" class="pz-t" font-size="18" font-weight="700">' + esc(f.n) + '</text>' : ''),
    r: f => '<circle r="21" fill="#6d120c"/><circle r="18.500" fill="#d32f26" stroke="#fff" stroke-width="3"/>' + (f.n ? '<text y="6.5" class="pz-t" font-size="18" font-weight="700">' + esc(f.n) + '</text>' : ''),
    b: () => '<circle r="11" fill="#fff" stroke="#17120d" stroke-width="2"/><path d="M0-5 5-1.500 3 4H-3L-5-1.500Z" fill="#17120d"/>',
    c: () => '<path d="M0-15 12 11H-12Z" fill="#ff8a1f" stroke="#a84c00" stroke-width="1.500" stroke-linejoin="round"/><path d="M-5-3H5L7 2H-7Z" fill="#fff"/><rect x="-15" y="10" width="30" height="5" rx="2" fill="#c65f06"/>',
    g: f => '<g transform="rotate(' + (+f.n || 0) + ')"><path d="M0-48H34V48H0M12-48V48M23-48V48M0-24H34M0 0H34M0 24H34" fill="none" stroke="#fff" stroke-width="1.500" opacity=".7"/><path d="M0-50V50" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>',
    e: f => { const w = +f.n || 240; let s = '<rect x="0" y="-24" width="' + w + '" height="48" fill="none" stroke="#fae61a" stroke-width="4"/>'; for (let x = 40; x < w; x += 40) s += '<path d="M' + x + '-24V24" stroke="#fae61a" stroke-width="4"/>'; return s; },
    o: () => '<circle r="24" fill="none" stroke="#fae61a" stroke-width="5"/>', v: () => '<path d="M0-32V32M-9-32H9M-9 32H9" stroke="#fae61a" stroke-width="6" stroke-linecap="round"/>'
  };
  const ORD = 'eovgcrab', figura = (f, p) => '<g class="pz-f" data-f="' + f.id + '" data-k="' + f.k + '" transform="translate(' + f1(p[0]) + ' ' + f1(p[1]) + ')">' + FIG[f.k](f) + '</g>';
  /* Flecha: se recorta al salir de la ficha y antes de llegar */
  function flecha(m, i) {
    const l = [m.ini].concat(m.pts), a = l[0], b = l[1], z = l[l.length - 1], y = l[l.length - 2], rec = (p, q, d) => { const k = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, r = Math.min(d, k * .4); return [p[0] + (q[0] - p[0]) / k * r, p[1] + (q[1] - p[1]) / k * r]; }, ini = rec(a, b, m.tipo === 'p' ? 12 : 24), fin = rec(z, y, 6), an = Math.atan2(z[1] - y[1], z[0] - y[0]) * 180 / Math.PI;
    return '<g class="pz-a" data-p="' + i + '"><path d="' + camino(ini, l.slice(1, -1).concat([fin])) + '" fill="none" stroke="' + (m.tipo === 'd' ? '#fae61a' : '#fff') + '" stroke-width="5" stroke-linecap="round"' + (m.tipo === 'c' ? ' stroke-dasharray="3 13"' : '') + '/><path d="M2 0-17-9.500V9.500Z" fill="' + (m.tipo === 'd' ? '#fae61a' : '#fff') + '" transform="translate(' + f1(z[0]) + ' ' + f1(z[1]) + ') rotate(' + f1(an) + ')"/></g>';
  }
  function svg(e, o = {}) {
    const T = trama(e), pos = o.fin ? T.fin : null, F = T.F.slice().sort((a, b) => ORD.indexOf(a.k) - ORD.indexOf(b.k));
    return '<svg class="pz" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(e.t || 'Pizarra') + '"><style>.pz-t{fill:#fff;text-anchor:middle;font-family:"Saira Condensed",Arial,sans-serif}</style>' + campo(e) + '<g class="pz-as">' + T.pasos.map((p, i) => p.l.map(m => flecha(m, i)).join('')).join('') + '</g><g class="pz-fs">' + F.map(f => figura(f, pos ? pos[f.id] : [f.x, f.y])).join('') + '</g></svg>';
  }

  /* ── Reproductor ── */
  function ver(caja, e, o = {}) {
    const T = trama(e), n = T.pasos.length; let vivo = false, paso = -1, raf = 0, espera = 0, vel = 1;
    caja.innerHTML = '<div class="pz-c">' + svg(e) + '</div>' + (n ? '<p class="pz-tx" aria-live="off"></p><div class="pz-ct"><button type="button" class="pz-pl" aria-label="Reproducir"></button><div class="pz-ps">' + T.pasos.map((p, i) => '<button type="button" data-i="' + i + '" aria-label="Paso ' + (i + 1) + '"></button>').join('') + '</div><button type="button" class="pz-ve" aria-label="Velocidad">1x</button></div>' : '');
    const s = $('svg', caja), G = {}; $$('.pz-f', s).forEach(g => { G[g.dataset.f] = g; }); const pon = (id, p) => { if (G[id]) { G[id].setAttribute('transform', 'translate(' + f1(p[0]) + ' ' + f1(p[1]) + ')'); G[id]._p = p; } };
    const ICO = { si: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4h4v16H7zM14 4h4v16h-4z"/></svg>', no: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.500v15l13-7.500z"/></svg>' };
    const m0 = i => { T.F.forEach(f => pon(f.id, [f.x, f.y])); for (let k = 0; k < i; k++) T.pasos[k].l.forEach(final); }, final = m => { const u = m.pts[m.pts.length - 1]; pon(m.quien, u); if (m.bola) { const v = m.pts.length > 1 ? m.pts[m.pts.length - 2] : m.ini, d = Math.hypot(u[0] - v[0], u[1] - v[1]) || 1; pon(m.bola, [u[0] + (u[0] - v[0]) / d * 23, u[1] + (u[1] - v[1]) / d * 23]); } };
    const marca = i => { $$('.pz-ps button', caja).forEach((b, k) => { b.className = k === i ? 'on' : k < i ? 'ya' : ''; }); $$('.pz-a', s).forEach(a => { a.style.opacity = i < 0 ? .85 : +a.dataset.p === i ? 1 : +a.dataset.p < i ? .22 : 0; }); const z = i >= 0 ? T.pasos[i].z : null; $$('.pz-z rect:first-child', s).forEach((r, k) => { r.style.opacity = z == null ? .84 : k === z ? 1 : .74; }); const t = $('.pz-tx', caja); if (t) t.textContent = i < 0 ? e.obj || '' : T.pasos[i].t || ''; };
    const bot = () => { const b = $('.pz-pl', caja); if (b) { b.innerHTML = vivo ? ICO.si : ICO.no; b.setAttribute('aria-label', vivo ? 'Pausar' : 'Reproducir'); } };
    const para = () => { vivo = false; cancelAnimationFrame(raf); clearTimeout(espera); bot(); };
    function corre(i) {
      if (!caja.isConnected) return para(); if (i >= n) { espera = setTimeout(() => { if (vivo) { m0(0); corre(0); } }, 1300 / vel); return; } paso = i; m0(i); marca(i);
      const V = { p: 520, c: 260, d: 230 }, ms = T.pasos[i].l.map(m => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', camino(m.ini, m.pts)); const l = p.getTotalLength(); return { m, p, l, d: Math.max(350, l / V[m.tipo] * 1000) }; }), tot = Math.max(500, ...ms.map(x => x.d)); let t0 = 0;
      const cuadro = t => { if (!vivo) return; if (!t0) t0 = t; const k = (t - t0) * vel; ms.forEach(x => { const q = Math.min(1, k / (x.m.tipo === 'p' ? x.d : tot)), g = q < .5 ? 2 * q * q : 1 - Math.pow(2 - 2 * q, 2) / 2, a = x.p.getPointAtLength(x.l * g); pon(x.m.quien, [a.x, a.y]); if (x.m.bola) { const b = x.p.getPointAtLength(Math.min(x.l, x.l * g + 6)), c = x.p.getPointAtLength(Math.max(0, x.l * g - 6)), d = Math.hypot(b.x - c.x, b.y - c.y) || 1; pon(x.m.bola, [a.x + (b.x - c.x) / d * 23, a.y + (b.y - c.y) / d * 23]); } }); if (k < tot) raf = requestAnimationFrame(cuadro); else { T.pasos[i].l.forEach(final); espera = setTimeout(() => vivo && corre(i + 1), 650 / vel); } }; raf = requestAnimationFrame(cuadro);
    }
    const toca = i => { cancelAnimationFrame(raf); clearTimeout(espera); vivo = true; bot(); corre(i == null ? (paso < 0 || paso >= n - 1 ? 0 : paso) : i); };
    if (n) { $('.pz-pl', caja).onclick = () => vivo ? para() : toca(); $('.pz-c', caja).onclick = () => vivo ? para() : toca(); $$('.pz-ps button', caja).forEach(b => b.onclick = () => toca(+b.dataset.i)); $('.pz-ve', caja).onclick = ev => { vel = vel === 1 ? .5 : vel === .5 ? 1.5 : 1; ev.target.textContent = String(vel).replace('.', ',') + 'x'; }; marca(-1); bot(); if (o.auto !== false && !quieto()) espera = setTimeout(() => toca(0), 700); }
    return { para, toca };
  }

  /* ── Editor ── e se modifica en el sitio: {campo, fichas:[], pasos:[{t,m}]} */
  function editar(caja, e, alCambiar) {
    let tool = 'mover', junto = false; const hist = []; e.fichas = fichas(e); e.pasos = pasosDe(e).map(p => ({ t: p.t || '', m: p.m, z: p.z == null ? null : p.z }));
    const TOOLS = [['mover', 'Mover'], ['a', 'Jugador'], ['r', 'Rival'], ['b', 'Balón'], ['c', 'Cono'], ['g', 'Arco'], ['p', 'Pase'], ['C', 'Carrera'], ['d', 'Conducir'], ['borrar', 'Borrar']], fl = { p: 'p', C: 'c', d: 'd' }, mini = k => k === 'mover' ? '<path d="M0-16V16M-16 0H16M0-16-5-10M0-16 5-10M0 16-5 10M0 16 5 10M-16 0-10-5M-16 0-10 5M16 0 10-5M16 0 10 5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>' : k === 'borrar' ? '<path d="M-10-8H10M-7-8-5 13H5L7-8M-4-8V-13H4V-8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' : fl[k] ? '<path d="M-16 10 10-7" stroke="currentColor" stroke-width="4" stroke-linecap="round"' + (k === 'C' ? ' stroke-dasharray="2 8"' : '') + '/><path d="M16-11 3-9 9 1Z" fill="currentColor"/>' + (k === 'd' ? '<circle cx="-13" cy="-6" r="5" fill="currentColor"/>' : '') : k === 'g' ? '<path d="M-14 12V-12H14V12M-14-4H14M-5-12V12M5-12V12" stroke="currentColor" stroke-width="3" fill="none"/>' : FIG[k]({}).replace(/<text.*?<\/text>/, '');
    const guarda = () => { hist.push(JSON.stringify([e.fichas, e.pasos])); if (hist.length > 40) hist.shift(); }, nuevoId = k => { let n = 1; while (e.fichas.some(f => f.id === k + n)) n++; return k + n; };
    caja.innerHTML = '<div class="pz-tl" role="toolbar" aria-label="Herramientas">' + TOOLS.map(t => '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (t[0] === tool) + '"><svg viewBox="-24 -24 48 48" aria-hidden="true">' + mini(t[0]) + '</svg><span>' + t[1] + '</span></button>').join('') + '</div><div class="pz-c edita"></div><div class="pz-ec"><button type="button" class="btn btn-ghost btn-sm" data-x="des">Deshacer</button><button type="button" class="btn btn-ghost btn-sm" data-x="lim">Quitar flechas</button><label class="check"><input type="checkbox"><span>La próxima flecha va al mismo tiempo que la anterior</span></label></div><p class="muted pz-ay"></p>';
    const cv = $('.pz-c', caja), AY = { mover: 'Arrastra cualquier ficha para moverla.', p: 'Arrastra desde quien tiene el balón hasta el destino.', C: 'Arrastra desde un jugador hasta donde corre.', d: 'Arrastra desde un jugador hasta donde lleva el balón.', borrar: 'Toca una ficha para quitarla.' };
    const flechas = () => !!fl[tool], dib = () => { cv.innerHTML = svg(e, { fin: flechas() }); $('.pz-ay', caja).textContent = AY[tool] || 'Toca la cancha para ponerlo. Puedes tocar varias veces.'; if (alCambiar) alCambiar(e); };
    const pt = ev => { const r = $('svg', cv).getBoundingClientRect(); return [Math.max(15, Math.min(985, (ev.clientX - r.left) / r.width * W)), Math.max(15, Math.min(585, (ev.clientY - r.top) / r.height * H))]; }, cerca = (p, ks) => { const q = trama(e), P0 = flechas() ? q.fin : null; let m = null, d = 60; e.fichas.forEach(f => { if (ks && !ks.includes(f.k)) return; const c = P0 ? P0[f.id] : [f.x, f.y], x = Math.hypot(c[0] - p[0], c[1] - p[1]) - (f.k === 'b' ? 8 : 0); if (x < d) { d = x; m = f; } }); return m; };
    let ar = null;
    cv.onpointerdown = ev => {
      ev.preventDefault(); const p = pt(ev); try { cv.setPointerCapture(ev.pointerId); } catch (x) { }
      if (tool === 'mover') { const f = cerca(p); if (f) { guarda(); ar = { f }; } }
      else if (tool === 'borrar') { const f = cerca(p); if (f) { guarda(); e.fichas = e.fichas.filter(x => x !== f); e.pasos = e.pasos.map(s => Object.assign(s, { m: String(s.m).split(';').filter(m => !new RegExp('[:>/]' + f.id + '(>|/|$)').test(m)).join(';') })).filter(s => s.m); dib(); } }
      else if (flechas()) { const f = cerca(p, 'ar'), b = e.fichas.find(x => x.k === 'b'); if (!f) return U.$('.pz-ay', caja).textContent = 'Empieza la flecha sobre un jugador.'; if (tool !== 'C' && !b) { guarda(); e.fichas.push({ id: 'b1', k: 'b', x: Math.min(975, f.x + 23), y: f.y }); } ar = { f, de: trama(e).fin[f.id], a: p, flecha: true }; }
      else { guarda(); const id = nuevoId(tool); e.fichas.push(Object.assign({ id, k: tool, x: f1(p[0]), y: f1(p[1]) }, tool === 'a' || tool === 'r' ? { n: id.slice(1) } : tool === 'g' ? { n: p[0] < 500 ? '180' : '0' } : {})); dib(); }
    };
    cv.onpointermove = ev => { if (!ar) return; const p = pt(ev); if (ar.f && !ar.flecha) { ar.f.x = f1(p[0]); ar.f.y = f1(p[1]); const g = $('[data-f="' + ar.f.id + '"]', cv); if (g) g.setAttribute('transform', 'translate(' + p.map(f1).join(' ') + ')'); } else { ar.a = p; let g = $('.pz-tmp', cv); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'pz-tmp'); $('svg', cv).appendChild(g); } g.innerHTML = flecha({ tipo: fl[tool], ini: ar.de, pts: [p] }, 0); } };
    cv.onpointerup = cv.onpointercancel = ev => {
      if (!ar) return; const a = ar; ar = null; if (!a.flecha) return dib(); if (Math.hypot(a.a[0] - a.de[0], a.a[1] - a.de[1]) < 35) return dib(); guarda(); const t = fl[tool], otro = t === 'p' && cerca(a.a, 'ar'), dest = otro && otro !== a.f ? otro.id : a.a.map(Math.round).join(','), b = e.fichas.find(x => x.k === 'b'), m = t + ':' + (t === 'p' ? b.id : a.f.id) + '>' + dest, u = e.pasos[e.pasos.length - 1];
      if (junto && u) u.m += ';' + m; else e.pasos.push({ t: '', m }); junto = false; $('.pz-ec input', caja).checked = false; dib();
    };
    $$('[data-t]', caja).forEach(b => b.onclick = () => { tool = b.dataset.t; $$('[data-t]', caja).forEach(x => x.setAttribute('aria-pressed', x === b)); dib(); });
    $('[data-x=des]', caja).onclick = () => { const h = hist.pop(); if (h) { [e.fichas, e.pasos] = JSON.parse(h); dib(); } }; $('[data-x=lim]', caja).onclick = () => { guarda(); e.pasos = []; dib(); }; $('.pz-ec input', caja).onchange = ev => { junto = ev.target.checked; }; dib(); return { dib };
  }
  /* Imagen para el PDF */
  const png = (e, w = 1000) => new Promise((res, rej) => { const i = new Image(), h = w * H / W; i.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); res(c.toDataURL('image/jpeg', .85)); }; i.onerror = rej; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(e).replace('<svg ', '<svg width="' + w + '" height="' + h + '" ')); });
  App.pizarra = { svg, ver, editar, png };
})();
