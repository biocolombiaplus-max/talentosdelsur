/* ==========================================================================
   Sesión en cancha: cronómetro por bloque, pizarra en movimiento, avisos de
   cambio de estación y de mezcla de grupos, y cierre con evaluación.
   El reloj se guarda en el teléfono: si se cierra la app, sigue donde iba.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App, X = App.plan, P = X.P; const { U, UI } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico, KEY = 'tds_cancha', MEZCLA = 11 * 60;
  const lee = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }, pon = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) { } };
  const mmss = s => { const n = Math.abs(Math.round(s)); return (s < -0.5 ? '+' : '') + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
  let audio = null, luz = null; const activa = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) { } };
  const aviso = n => { if (navigator.vibrate) navigator.vibrate(Array(n).fill([220, 120]).flat()); if (!audio) return; try { for (let i = 0; i < n; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .32; o.frequency.value = 880; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .25); } } catch (e) { } };
  const vela = async on => { try { if (on && navigator.wakeLock) luz = await navigator.wakeLock.request('screen'); else if (!on && luz) { luz.release(); luz = null; } } catch (e) { } };

  X.verSesion = function (el, id) {
    const e = Object.assign({ id }, (S.data.entrenamientos || {})[id]); if (!e.fecha) { el.innerHTML = App.empty('Esta sesión ya no existe.', ' <a href="#/plan">Volver a la semana</a>'); return () => { if ((S.data.entrenamientos || {})[id]) App.refresh = X.verSesion(el, id); }; }
    const s = X.sesion(id); if (!s) { el.innerHTML = '<div class="card empty">Esta sesión todavía no tiene plan.' + (X.edit() ? '<br><button class="btn btn-primary mt" id="ap">Armar plan</button>' : '') + '</div>'; if ($('#ap', el)) $('#ap', el).onclick = () => X.editar(id, () => setTimeout(() => X.verSesion(el, id), 200)); return () => { if (X.sesion(id)) App.refresh = X.verSesion(el, id); }; }
    let v = lee(); if (v && v.id !== id) v = null; let i = v ? v.i : 0, k = 0, manual = false, rep = null, firma = JSON.stringify(s);
    const B = s.bloques.map(b => Object.assign({}, b, { ej: [].concat(b.ej || []).filter(x => X.ej(x)) })), F = P.FOCOS[s.foco], vivo = () => !!v, seg = () => v ? v.ac + (v.t0 ? (Date.now() - v.t0) / 1000 : 0) : 0, dur = j => (v && v.min && v.min[j] || B[j].min) * 60;
    el.innerHTML = '<a class="pl-volver" href="#/plan">‹ Semana</a><section class="pl-can" id="can"></section><div class="pl-2"><div id="pz"></div><div class="card" id="lb"></div></div><div id="cie"></div>';
    const can = $('#can', el), save = () => pon(v);

    function cab() {
      const b = B[i], n = seg(), d = dur(i), q = d - n;
      can.className = 'pl-can' + (vivo() ? ' vivo' : '') + (vivo() && b.tipo === 'agua' ? ' agua' : ''); can.style.setProperty('--c', F.c);
      can.innerHTML = vivo() ? '<div class="pl-ch"><span>Bloque ' + (i + 1) + ' de ' + B.length + '</span>' + X.chip(s.foco) + '</div><h3>' + esc(b.t) + '</h3><div class="pl-re" role="timer">' + mmss(q) + '</div><div class="pl-pr"><i style="width:' + Math.min(100, n / d * 100) + '%"></i></div><p class="pl-no">' + esc(b.nota || '') + '</p><p class="pl-avi hidden" role="status"></p><div class="pl-bt"><button class="btn btn-ghost" data-a="mas">+1 min</button><button class="btn btn-ghost" data-a="pau">' + (v.t0 ? 'Pausar' : 'Seguir') + '</button><button class="btn btn-primary btn-lg" data-a="sig">' + (i < B.length - 1 ? 'Siguiente' : 'Terminar sesión') + '</button></div>' :
        '<div class="pl-ch"><span>' + esc(U.fdate(e.fecha, 'long') + (e.hora ? ', ' + e.hora : '')) + '</span>' + X.chip(s.foco) + '</div><h3>' + esc(X.tema(s.foco)) + '</h3><p class="pl-no">' + esc(App.catName(e.categoria)) + '. ' + P.LINEAS[s.linea].t + '. ' + P.minDe(s, e) + ' minutos' + (e.lugar ? ', ' + esc(e.lugar) : '') + '.</p>' + X.tira(s) + '<div class="pl-bt">' + (X.edit() && !s.hecha ? (e.fecha <= U.today() ? '<button class="btn btn-primary btn-lg" data-a="ini">Empezar sesión</button>' : '') + (e.fecha <= U.today() ? '<button class="btn btn-ghost" data-a="cer">Cerrar y evaluar</button>' : '') + '<button class="btn btn-ghost" data-a="edi">Editar plan</button>' : X.edit() ? '<button class="btn btn-ghost" data-a="cer">Corregir evaluación</button>' : '') + '<button class="btn btn-ghost" data-a="pdf">Hoja de la sesión</button></div>';
      $$('[data-a]', can).forEach(b => b.onclick = () => ACC[b.dataset.a](b));
    }
    const ACC = {
      ini() { const o = lee(); const go = () => { activa(); vela(true); v = { id, i: 0, ac: 0, t0: Date.now(), real: [], min: {} }; i = 0; k = 0; save(); todo(); can.scrollIntoView({ block: 'start' }); }; if (o && o.id !== id && (S.data.entrenamientos || {})[o.id] && Date.now() - (o.t0 || 0) < 3 * 36e5) return UI.confirm('Hay otra sesión en marcha. Si empiezas esta, el reloj de la otra se pierde.', { ok: 'Empezar esta' }).then(r => r && go()); go(); },
      pau() { activa(); if (v.t0) { v.ac = seg(); v.t0 = null; vela(false); } else { v.t0 = Date.now(); vela(true); } save(); cab(); },
      mas() { v.min[i] = dur(i) / 60 + 1; v.fin = false; save(); cab(); lista(); },
      sig() { activa(); v.real[i] = Math.max(0, Math.round(seg() / 60)); if (i < B.length - 1) { i++; v.i = i; v.ac = 0; v.t0 = Date.now(); v.fin = false; v.k = 0; v.mz = false; k = 0; manual = false; save(); todo(); aviso(1); } else { v.ac = seg(); v.t0 = null; save(); cab(); vela(false); X.cerrar(id, v.real.slice(), () => { pon(null); v = null; }); } },
      cer() { X.cerrar(id); }, edi() { X.editar(id); },
      async pdf(b) { b.disabled = true; try { await X.hoja(e, s); } catch (x) { console.error(x); UI.toast('No se pudo generar la hoja', 'err'); } b.disabled = false; }
    };
    function lista() {
      const lb = $('#lb', el); let t = 0; lb.innerHTML = '<div class="card-hd"><h3>Bloques</h3><span class="sub">' + B.reduce((a, b, j) => a + Math.round(dur(j) / 60), 0) + ' min</span></div><ol class="pl-li">' + B.map((b, j) => { const ini = t; t += dur(j) / 60; return '<li class="' + (j === i ? 'on' : vivo() && j < i ? 'ya' : '') + (b.tipo === 'agua' ? ' agua' : '') + '"><button type="button" data-b="' + j + '"><span class="pl-mi">' + Math.round(dur(j) / 60) + '\'</span><span class="grow"><b>' + esc(b.t) + '</b><small>' + (b.ej.length ? b.ej.map(x => esc(X.ej(x).t)).join(', ') : esc(b.nota || '')) + '</small></span><em>' + ini + '\'</em></button></li>'; }).join('') + '</ol>';
      $$('[data-b]', lb).forEach(b => b.onclick = () => { const j = +b.dataset.b; if (vivo()) { if (j === i) return; mira(j); return; } i = j; k = 0; lista(); tablero(); $('#pz', el).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    }
    let otro = null; const mira = j => { otro = j; tablero(j); $('#pz', el).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    function tablero(j) {
      const c = $('#pz', el), b = B[j == null ? i : j]; if (rep) rep.para(); rep = null; const act = j == null || j === i; if (act) otro = null; let q = act ? Math.min(k, b.ej.length - 1) : 0;
      if (!b.ej.length) { c.innerHTML = '<div class="card pl-cha ' + b.tipo + '"><h3>' + esc(b.t) + '</h3><p>' + esc(b.nota || '') + '</p>' + (b.tipo === 'charla' ? '<p><b>' + F.t + ': ' + F.s.toLowerCase() + '.</b> ' + F.d + '</p><div class="pl-buc"><span>Pensar</span><span>Decidir</span><span>Ejecutar</span><span>Evaluar</span></div>' : b.tipo === 'agua' ? '<p>Una sola corrección por línea. Todos toman agua.</p>' : b.tipo === 'calma' ? '<ul><li>¿Qué nos salió bien?</li><li>¿Qué ajustamos la próxima vez?</li><li>Aplauso para todos.</li></ul>' : '') + '</div>'; return; }
      const pinta = () => { const x = X.ej(b.ej[q]); c.innerHTML = '<div class="card">' + (act ? '' : '<p class="muted mb">Estás viendo el bloque ' + (j + 1) + '. <button type="button" class="pl-lk" data-vol>Volver al bloque en marcha</button></p>') + (b.ej.length > 1 ? '<div class="nc-chips mb">' + b.ej.map((y, n) => '<button type="button" class="nc-chip" data-e="' + n + '" aria-pressed="' + (n === q) + '">' + esc(X.ej(y).t) + '</button>').join('') + '</div>' : '<h3 class="ct-h">' + esc(x.t) + '</h3>') + '<div id="pzv"></div>' + X.fichaEj(x) + '</div>'; if (rep) rep.para(); rep = App.pizarra.ver($('#pzv', c), x); $$('[data-e]', c).forEach(z => z.onclick = () => { q = +z.dataset.e; if (act) { k = q; manual = true; } pinta(); }); const w = $('[data-vol]', c); if (w) w.onclick = () => tablero(); }; pinta();
    }
    function cierre() {
      const c = $('#cie', el); if (!s.hecha) { c.innerHTML = ''; return; } const cr = P.critDe(s.linea).filter(x => (s.crit || {})[x[0]]);
      c.innerHTML = '<div class="card mt"><div class="card-hd"><h3>Cómo salió</h3><span class="sub">' + esc(s.cerro || '') + '</span></div><div class="pl-cr">' + cr.map(x => X.medidor(x[1], s.crit[x[0]], P.ESCALA[s.crit[x[0]]])).join('') + '</div>' + (s.esf ? '<p class="mt">Esfuerzo del grupo: <b>' + (P.ESFUERZO.find(x => x[0] === +s.esf) || [0, s.esf])[1].toLowerCase() + '</b>. Asistieron ' + Object.keys(e.asistencia || {}).length + '.</p>' : '') + (s.nota ? '<blockquote class="in-nota"><p>' + esc(s.nota) + '</p></blockquote>' : '') + '</div>';
    }
    const todo = () => { cab(); lista(); tablero(); cierre(); }; todo(); if (v && v.t0) vela(true);

    /* Reloj */
    const tic = setInterval(() => {
      if (!can.isConnected) { clearInterval(tic); if (rep) rep.para(); vela(false); return; } if (!v || !v.t0) return; const b = B[i], n = seg(), d = dur(i), q = d - n, r = $('.pl-re', can); if (!r) return;
      r.textContent = mmss(q); r.classList.toggle('pasado', q < 0); $('.pl-pr i', can).style.width = Math.min(100, n / d * 100) + '%'; const av = (t, m) => { const a = $('.pl-avi', can); a.textContent = t; a.classList.remove('hidden'); aviso(m); };
      if (q <= 0 && !v.fin) { v.fin = true; save(); av(i < B.length - 1 ? 'Tiempo. Sigue: ' + B[i + 1].t : 'Tiempo. Cierra la sesión.', 3); }
      else if (b.ej.length > 1) { const nk = Math.min(b.ej.length - 1, Math.floor(n / (d / b.ej.length))); if (nk > (v.k || 0)) { v.k = nk; k = nk; manual = false; save(); if (otro == null) tablero(); av('Cambio: ' + X.ej(b.ej[nk]).t + '. Mezcla los grupos.', 2); } }
      else if (b.tipo === 'trabajo' && d > MEZCLA + 60 && n > MEZCLA && !v.mz) { v.mz = true; save(); av('Mezcla los grupos A, B y C.', 2); }
    }, 250);
    return () => { const n = X.sesion(id); if (!n) return App.go('plan'); if (JSON.stringify(n) !== firma) { clearInterval(tic); if (rep) rep.para(); App.refresh = X.verSesion(el, id); } };
  };

  X.medidor = (t, n, tx) => '<div class="pl-me"><span>' + esc(t) + '</span><span class="pl-mb" role="img" aria-label="' + String(n).replace('.', ',') + ' de 4"><i style="width:' + n / 4 * 100 + '%"></i></span><b>' + esc(tx) + '</b></div>';
  X.fichaEj = x => '<div class="pl-fe"><p>' + esc(x.obj || '') + '</p>' + (x.esp || x.mat ? '<dl>' + (x.esp ? '<div><dt>Espacio</dt><dd>' + esc(x.esp) + '</dd></div>' : '') + (x.mat ? '<div><dt>Material</dt><dd>' + esc(x.mat) + '</dd></div>' : '') + '</dl>' : '') + ([].concat(x.claves || []).length ? '<ul>' + [].concat(x.claves).map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') + '</div>';

  /* ── Cierre: asistencia, criterios y esfuerzo ── */
  X.cerrar = function (id, real, listo) {
    const e = Object.assign({ id }, (S.data.entrenamientos || {})[id]), ya = X.sesion(id), li = ya ? ya.linea : X.linea(e.categoria), jug = App.can('asistencia', 'e') ? X.jug(e.categoria) : [], as = Object.assign({}, e.asistencia || {}), cr = Object.assign({}, (ya || {}).crit); let esf = (ya || {}).esf || 0; const body = document.createElement('div');
    if (!Object.keys(as).length) Object.entries(e.confirmados || {}).forEach(([a, r]) => { if (r === 'si' && jug.some(j => j.id === a)) as[a] = true; });
    const seg = (k, l, v, t) => '<div class="pl-sg" role="radiogroup" aria-label="' + esc(t) + '">' + l.map(x => '<button type="button" role="radio" data-r="' + k + '" data-v="' + x[0] + '" aria-checked="' + (+v === x[0]) + '">' + x[1] + '</button>').join('') + '</div>', esc4 = P.ESCALA.map((t, n) => [n, t]).slice(1);
    const cta = () => { const c = $('#pln', body); if (c) c.textContent = jug.filter(a => as[a.id]).length + ' de ' + jug.length; };
    body.innerHTML = (jug.length ? '<div class="pl-et"><h4>¿Quiénes vinieron?</h4><span id="pln"></span></div><button type="button" class="btn btn-ghost btn-sm mb" data-all>Marcar a todos</button><div class="pl-as">' + jug.map(a => '<button type="button" data-j="' + a.id + '" aria-pressed="' + !!as[a.id] + '">' + App.avatar(a) + '<span>' + esc(X.corto(a)) + '</span></button>').join('') + '</div>' : '') +
      '<div class="pl-et"><h4>¿Cómo respondió el grupo?</h4></div>' + P.critDe(li).map(c => '<div class="pl-q"><b>' + c[1] + '</b><small>' + c[2] + '</small>' + seg(c[0], esc4, cr[c[0]], c[1]) + '</div>').join('') + '<div class="pl-q"><b>Esfuerzo de la sesión</b><small>Qué tan exigente se sintió para el grupo</small>' + seg('_esf', P.ESFUERZO, esf, 'Esfuerzo') + '</div><div class="field mt"><label for="plno">Nota para la próxima sesión (opcional)</label><textarea id="plno" rows="2" placeholder="Ej: insistir en el control con la pierna menos hábil">' + esc((ya || {}).nota || '') + '</textarea></div>';
    cta(); const ta = b => { b.setAttribute('aria-pressed', !!as[b.dataset.j]); cta(); }; $$('[data-j]', body).forEach(b => b.onclick = () => { if (as[b.dataset.j]) delete as[b.dataset.j]; else as[b.dataset.j] = true; ta(b); }); const al = $('[data-all]', body); if (al) al.onclick = () => { jug.forEach(a => { as[a.id] = true; }); $$('[data-j]', body).forEach(ta); };
    $$('[data-r]', body).forEach(b => b.onclick = () => { if (b.dataset.r === '_esf') esf = +b.dataset.v; else cr[b.dataset.r] = +b.dataset.v; $$('[data-r="' + b.dataset.r + '"]', body).forEach(x => x.setAttribute('aria-checked', x === b)); });
    UI.modal({ title: 'Evaluar la sesión del ' + U.fdate(e.fecha, 'short'), size: 'lg', body, actions: [{ label: 'Ahora no' }, { label: 'Guardar y cerrar', cls: 'btn-primary', onClick: async () => {
      if (jug.length && !Object.keys(as).length) { UI.toast('Marca quiénes vinieron', 'warn'); return false; } const falta = P.critDe(li).find(c => !cr[c[0]]); if (falta || !esf) { UI.toast(falta ? 'Falta evaluar: ' + falta[1] : 'Falta el esfuerzo de la sesión', 'warn'); const q = $('[data-r="' + (falta ? falta[0] : '_esf') + '"]', body); if (q) q.closest('.pl-q').scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
      const base = ya ? JSON.parse(JSON.stringify(ya)) : P.sesionDe(li, P.LINEAS[li].focos[0], +e.duracion || 0), up = {}; if (real && real.length) base.real = base.bloques.map((b, i) => real[i] == null ? b.min : real[i]); base.crit = {}; P.critDe(li).forEach(c => { base.crit[c[0]] = cr[c[0]]; });
      up['plan/sesiones/' + id] = Object.assign(base, { esf, nota: $('#plno', body).value.trim(), hecha: (ya || {}).hecha || Date.now(), cerro: S.me.nombre }); if (jug.length) up['entrenamientos/' + id + '/asistencia'] = as; if (listo) listo(); await C.db.update('', up); App.audit('Sesión cerrada', App.catName(e.categoria) + ' ' + e.fecha); UI.toast('Sesión cerrada. Ya cuenta en el informe.');
    } }] });
  };

  /* Hoja para imprimir o mandar al otro entrenador */
  X.hoja = async (e, s) => {
    const ids = [...new Set(s.bloques.flatMap(b => [].concat(b.ej || [])))].map(x => X.ej(x)).filter(Boolean), im = {}; for (const x of ids) im[x.id] = await App.pizarra.png(x, 900);
    const b = await C.PDF.blob('sesion', null, { e, s, ejs: ids, im, cat: App.catName(e.categoria), linea: P.LINEAS[s.linea], foco: P.FOCOS[s.foco], tema: X.tema(s.foco) }), n = 'Sesion_' + e.fecha + '_' + App.catName(e.categoria).normalize('NFD').replace(/[^A-Za-z0-9]+/g, '_') + '.pdf';
    UI.modal({ title: 'Hoja de la sesión', size: 'sm', body: '<p>' + X.plural(s.bloques.length, 'bloque', 'bloques') + ', ' + X.plural(ids.length, 'ejercicio con su pizarra', 'ejercicios con su pizarra') + ' y puntos clave.</p>', actions: [{ label: 'Descargar', onClick: () => { U.saveBlob(b, n); return false; } }, { label: 'Enviar', cls: 'btn-wa', onClick: () => C.Share.sharePdf(b, n, 'Sesión del ' + U.fdate(e.fecha, 'long') + ', ' + App.catName(e.categoria) + '. Foco: ' + P.FOCOS[s.foco].t + '.', '') }] });
  };
})();
