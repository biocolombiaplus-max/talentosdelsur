/* ==========================================================================
   Plan de entrenamiento: marco del módulo, semana por categoría y armado de
   sesiones. La cancha está en plan-cancha.js; ejercicios, grupos, método e
   informes en plan-mas.js. Todo lo de aquí es solo del cuerpo técnico y la
   administración: las familias ven el tema y la hora, nunca niveles ni notas.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App, P = window.PLAN; const { U, UI, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const ui = App.ui.plan = { cat: null, sem: null, foco: '', per: '4s', mio: false };
  const pl = () => S.data.plan || {}, edit = () => App.can('plan', 'e'), sesion = id => (pl().sesiones || {})[id] || null, propios = () => pl().ejercicios || {}, ej = id => P.ejDe(id, propios());
  const edad = cat => /^\d{4}$/.test(cat) ? CFG.TEMPORADA - cat : null, linea = cat => (pl().lineas || {})[cat] || (cat === 'todas' ? 'desarrollo' : P.lineaDe(edad(cat)));
  const jug = cat => App.can('atletas') ? App.activos().filter(a => cat === 'todas' || String(a.categoria) === String(cat)).sort((a, b) => U.fullName(a).localeCompare(U.fullName(b))) : [];
  const mas = (f, n) => { const d = U.parseDate(f); d.setDate(d.getDate() + n); return U.iso(d); }, dela = (e, cat) => String(e.categoria) === String(cat) || e.categoria === 'todas', corto = a => (a.nombres || '').split(' ')[0] + ' ' + (a.apellidos || '').split(' ')[0];
  const TEMA = { roja: 'Salida limpia', violeta: 'Equilibrio y coberturas', amarilla: 'Progresión y ruptura', verde: 'Llegada y presión' }, tema = f => TEMA[f] || P.FOCOS[f].t, plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);
  function catIni() {
    if (ui.cat) return ui.cat; const c = S.me && S.me.categorias, m = !c ? [] : Array.isArray(c) ? c : Object.keys(c), h = U.today(), pr = App.list('entrenamientos').filter(e => e.categoria !== 'todas' && e.fecha >= h).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
    return ui.cat = String(m[0] || (pr && pr.categoria) || (App.can('atletas') && App.activos()[0] || {}).categoria || CFG.CATEGORIAS[8].id);
  }

  /* ── Piezas compartidas ── */
  const chip = (f, x) => '<span class="pl-f" style="--c:' + P.FOCOS[f].c + '">' + esc(x || P.FOCOS[f].t) + '</span>';
  const selCat = () => '<select class="cat-sel" id="plc" aria-label="Categoría">' + App.opts(App.catOpts(), ui.cat) + '</select>';
  /* Reparto en una sola barra con sus nombres debajo */
  const barra = l => { const t = l.reduce((a, x) => a + x.min, 0); return t ? '<div class="pl-bar" role="img" aria-label="' + l.map(x => P.FOCOS[x.id].t + ' ' + x.pct + '%').join(', ') + '">' + l.filter(x => x.min).map(x => '<i style="flex:' + x.min + ';background:' + P.FOCOS[x.id].c + '" title="' + P.FOCOS[x.id].t + ': ' + x.min + ' min"></i>').join('') + '</div><div class="pl-ley">' + l.map(x => '<span><i style="background:' + P.FOCOS[x.id].c + '"></i>' + P.FOCOS[x.id].t + ' <b>' + x.pct + '%</b></span>').join('') + '</div>' : ''; };
  const CB = { charla: '#79857f', trabajo: '', agua: '#5db3e6', juego: '#5c6862', calma: '#b6c2bc' };
  const tira = s => '<div class="pl-tira" aria-hidden="true">' + s.bloques.map(b => '<i style="flex:' + b.min + ';background:' + (CB[b.tipo] || P.FOCOS[s.foco].c) + '"></i>').join('') + '</div>';
  const portada = s => { const b = s.bloques.filter(x => x.ej && x.ej.length && x.tipo === 'trabajo').sort((a, c) => c.min - a.min)[0] || s.bloques.find(x => x.ej && x.ej.length); return b && ej([].concat(b.ej)[0]) || ej(P.PRIN[s.foco]); };
  App.plan = { P, ui, pl, edit, sesion, propios, ej, edad, linea, jug, mas, dela, corto, tema, plural, chip, selCat, barra, tira, portada, catIni, tabs: {} };

  /* ── Marco con pestañas ── */
  const TABS = [['semana', 'Semana'], ['ejercicios', 'Ejercicios'], ['grupos', 'Grupos'], ['informe', 'Informe'], ['metodo', 'Método']];
  App.views.plan = {
    title: 'Plan de entrenamiento', mod: 'plan', sub: 'Sesiones, ejercicios, grupos e informes',
    render(el, args) {
      catIni(); if (args[0] === 'sesion') return App.plan.verSesion(el, args[1]);
      const t = TABS.some(x => x[0] === args[0]) ? args[0] : 'semana'; if (args[1] && t !== 'metodo') ui.cat = args[1];
      el.innerHTML = '<nav class="tabs" aria-label="Plan de entrenamiento">' + TABS.map(x => '<button data-go="' + x[0] + '" class="' + (x[0] === t ? 'on' : '') + '"' + (x[0] === t ? ' aria-current="page"' : '') + '>' + x[1] + '</button>').join('') + '</nav><div id="plb"></div>';
      $$('[data-go]', el).forEach(b => b.onclick = () => App.go('plan/' + b.dataset.go)); const on = $('.tabs .on', el); if (on.offsetLeft > 200) on.parentNode.scrollLeft = on.offsetLeft - 60;
      const caja = $('#plb', el), draw = () => { App.plan.tabs[t](caja, draw); const s = $('#plc', caja); if (s) s.onchange = () => { ui.cat = s.value; draw(); }; }; draw(); return draw;
    }
  };

  /* ── Semana ── */
  App.plan.tabs.semana = (el, draw) => {
    const cat = ui.cat, hoy = U.today(), ini = ui.sem || (ui.sem = P.lunes(hoy)), fin = mas(ini, 6), L = P.LINEAS[linea(cat)], l = App.list('entrenamientos').filter(e => dela(e, cat) && e.fecha >= ini && e.fecha <= fin).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)), con = l.map(e => ({ e, s: sesion(e.id) }));
    const nin = L.base === 'nino', f = {}; con.forEach(x => { if (x.s) Object.entries(P.reparto(x.s, propios(), nin)).forEach(([k, m]) => { f[k] = (f[k] || 0) + m; }); }); const tf = L.focos.reduce((t, k) => t + (f[k] || 0), 0), bar = L.focos.map(k => ({ id: k, min: Math.round(f[k] || 0), pct: tf ? Math.round((f[k] || 0) / tf * 100) : 0 }));
    const esta = ini === P.lunes(hoy), sin = con.filter(x => !x.s && x.e.fecha >= hoy).length, puede = edit() && fin >= hoy;
    el.innerHTML = '<div class="pl-top">' + selCat() + '<div class="pl-sem"><button class="icon-btn" data-m="-7" aria-label="Semana anterior">‹</button><b>' + (esta ? 'Esta semana' : 'Del ' + U.fdate(ini, 'dm') + ' al ' + U.fdate(fin, 'dm')) + '</b><button class="icon-btn" data-m="7" aria-label="Semana siguiente">›</button></div></div>' +
      '<section class="nu-pan nm-pan"><div class="nm-top"><div><small>' + esc(App.catName(cat)) + '</small><h3>' + L.t + '</h3><span>' + L.d + '</span></div><div class="nm-ac">' + (edit() ? '<button class="btn btn-ghost" id="pll">Cambiar línea</button>' : '') + (puede ? '<button class="btn btn-primary btn-lg" id="pls">Armar la semana</button>' : '') + '</div></div>' +
      '<dl class="nm-nums pl-n3"><div><dt>Sesiones</dt><dd>' + l.length + '</dd></div><div><dt>Minutos</dt><dd>' + con.reduce((t, x) => t + P.minDe(x.s, x.e), 0) + '</dd></div><div><dt>El plan sugiere</dt><dd>' + ({ iniciacion: '2 a 3', formativa: '3', desarrollo: '3 a 4', nacional: '4 a 5', evolucion: '4 a 6' })[linea(cat)] + ' días</dd></div></dl>' + (tf ? '<div class="mt">' + barra(bar) + '</div>' : '') + '</section>' +
      (sin && edit() && l.length ? '<p class="pl-av">' + (sin === 1 ? 'Hay una sesión sin plan.' : 'Hay ' + sin + ' sesiones sin plan.') + ' Con “Armar la semana” se completan solas.</p>' : '') +
      '<div class="pl-g">' + con.map(({ e, s }) => tarjeta(e, s, hoy)).join('') + '</div>' + (l.length ? '' : '<div class="card empty">No hay sesiones en esta semana.' + (puede ? ' Toca “Armar la semana” y la app propone los días, los focos y los ejercicios.' : '') + '</div>');
    $$('[data-m]', el).forEach(b => b.onclick = () => { ui.sem = mas(ini, +b.dataset.m); draw(); }); if ($('#pls', el)) $('#pls', el).onclick = () => armar(cat, ini); if ($('#pll', el)) $('#pll', el).onclick = () => elegirLinea(cat);
    $$('[data-pe]', el).forEach(b => b.onclick = () => editar(b.dataset.pe)); $$('[data-pc]', el).forEach(b => b.onclick = () => App.plan.cerrar(b.dataset.pc));
  };
  function tarjeta(e, s, hoy) {
    const d = U.parseDate(e.fecha), pas = e.fecha < hoy, vino = Object.keys(e.asistencia || {}).length, est = s && s.hecha ? ['b-green', 'Cerrada'] : pas ? ['b-gold', 'Sin cerrar'] : e.fecha === hoy ? ['b-red', 'Hoy'] : null;
    return '<article class="card pl-s"><header><div class="datebox"><b>' + d.getDate() + '</b><span>' + U.DIAS[d.getDay()].slice(0, 3) + '</span></div><div class="grow"><h3>' + esc(s ? tema(s.foco) : e.tema || 'Entrenamiento') + '</h3><small>' + esc([e.hora, e.lugar, P.minDe(s, e) + ' min'].filter(Boolean).join(', ')) + '</small></div>' + (est ? '<span class="badge ' + est[0] + '">' + est[1] + '</span>' : '') + '</header>' +
      (s ? '<a class="pl-mini" href="#/plan/sesion/' + e.id + '" aria-label="Abrir sesión">' + App.pizarra.svg(portada(s)) + '</a>' + tira(s) + '<div class="pl-m">' + chip(s.foco) + '<span>' + plural(s.bloques.length, 'bloque', 'bloques') + (vino ? ', ' + plural(vino, 'asistente', 'asistentes') : '') + '</span></div>' : '<div class="pl-vacia">' + ico('train') + '<span>Aún no tiene plan</span></div>') +
      '<footer>' + (s ? '<a class="btn btn-' + (e.fecha === hoy && !s.hecha ? 'primary' : 'ghost') + '" href="#/plan/sesion/' + e.id + '">' + (e.fecha === hoy && !s.hecha && edit() ? 'Ir a la cancha' : 'Ver sesión') + '</a>' : '') + (edit() ? (pas && !(s && s.hecha) ? '<button class="btn btn-primary" data-pc="' + e.id + '">Cerrar y evaluar</button>' : s && s.hecha ? '' : '<button class="btn btn-' + (s ? 'ghost' : 'primary') + '" data-pe="' + e.id + '">' + (s ? 'Editar plan' : 'Armar plan') + '</button>') : '') + '</footer></article>';
  }
  const lineaHTML = v => '<div class="pl-lin" role="radiogroup" aria-label="Línea">' + Object.entries(P.LINEAS).map(([k, x]) => '<button type="button" role="radio" data-l="' + k + '" aria-checked="' + (k === v) + '"><b>' + x.t + '</b><small>' + x.d + '</small></button>').join('') + '</div>';
  function elegirLinea(cat) {
    let v = linea(cat); UI.modal({ title: 'Línea de ' + App.catName(cat), body: '<p class="muted mb">Define la duración, la sesión tipo y los criterios de evaluación de esta categoría.</p>' + lineaHTML(v), onOpen: ov => $$('[data-l]', ov).forEach(b => b.onclick = () => { v = b.dataset.l; $$('[data-l]', ov).forEach(x => x.setAttribute('aria-checked', x === b)); }), actions: [{ label: 'Cancelar' }, { label: 'Guardar línea', cls: 'btn-primary', onClick: async () => { await C.db.set('plan/lineas/' + cat, v); UI.toast('Línea guardada'); } }] });
  }

  /* ── Armar la semana ── días, foco de cada día y listo */
  function historia(cat, dias) { const h = U.today(), R = P.resumen({ cat, linea: linea(cat), desde: mas(h, -(dias || 28)), hasta: h, hoy: h, ent: S.data.entrenamientos, plan: pl().sesiones, partidos: {}, jug: [], propios: propios() }); return P.ordenFocos(linea(cat), R.focos); }
  function armar(cat, ini) {
    const hoy = U.today(), li = linea(cat), L = P.LINEAS[li], ent = App.list('entrenamientos').filter(e => dela(e, cat)), dias = [0, 1, 2, 3, 4, 5, 6].map(i => mas(ini, i)), tiene = {}; ent.forEach(e => { if (dias.includes(e.fecha) && !tiene[e.fecha]) tiene[e.fecha] = e; });
    const cta = {}; ent.filter(e => e.fecha >= mas(hoy, -35)).forEach(e => { const k = (U.parseDate(e.fecha).getDay() + 6) % 7; cta[k] = (cta[k] || 0) + 1; }); const hab = Object.entries(cta).sort((a, b) => b[1] - a[1]).map(x => +x[0]).slice(0, L.dias), base = hab.length ? hab : [1, 3, 4, 0].slice(0, L.dias), ult = ent.sort((a, b) => b.fecha.localeCompare(a.fecha))[0] || {};
    const orden = historia(cat), sel = dias.map((f, i) => f >= hoy && (!!tiene[f] || base.includes(i))), focos = {}; let hora = ult.hora || '16:00', lugar = ult.lugar || (App.cfg().sedes || CFG.SEDES || [])[0] || '', dur = P.durDe(li); const abre = i => tiene[dias[i]] && sesion(tiene[dias[i]].id);
    const asigna = () => { let k = 0; dias.forEach((f, i) => { if (!sel[i]) return; const s = abre(i); if (s) return; if (!focos[i]) focos[i] = orden[k % orden.length]; k++; }); }; asigna();
    const sedes = [...new Set([].concat(App.cfg().sedes || CFG.SEDES || [], lugar).filter(Boolean))], body = document.createElement('div'), min = []; for (let m = L.min[0]; m <= L.min[1]; m += 5) min.push([m, m + ' minutos']); if (!min.some(x => x[0] === dur)) min.push([dur, dur + ' minutos']); min.sort((a, b) => a[0] - b[0]);
    const dib = () => {
      const n = sel.filter((x, i) => x && !abre(i)).length;
      body.innerHTML = '<p class="muted mb">' + L.t + '. Empieza por lo que menos se ha trabajado en las últimas cuatro semanas.</p><div class="pl-dias" role="group" aria-label="Días">' + dias.map((f, i) => '<button type="button" data-d="' + i + '" aria-pressed="' + sel[i] + '"' + (f < hoy ? ' disabled' : '') + '><small>' + U.DIAS[U.parseDate(f).getDay()].slice(0, 3) + '</small><b>' + U.parseDate(f).getDate() + '</b></button>').join('') + '</div>' +
        '<div class="form-grid mt"><div class="field"><label>Hora</label><input type="time" data-c="hora" value="' + hora + '"></div><div class="field"><label>Duración</label><select data-c="dur">' + App.opts(min, dur) + '</select></div><div class="field full"><label>Cancha</label>' + (sedes.length ? '<select data-c="lugar">' + App.opts(sedes, lugar) + '</select>' : '<input data-c="lugar" value="' + esc(lugar) + '" placeholder="Nombre de la cancha">') + '</div></div>' +
        '<div class="mt">' + dias.map((f, i) => { if (!sel[i]) return ''; const s = abre(i); return '<div class="fila"><span class="grow"><b>' + U.DIAS[U.parseDate(f).getDay()] + ' ' + U.parseDate(f).getDate() + '</b><small>' + (s ? 'Ya tiene plan, no se cambia' : tiene[f] ? 'Ya está programada a las ' + esc(tiene[f].hora || '') + '. Se le agrega el plan.' : 'Sesión nueva') + '</small></span>' + (s ? chip(s.foco) : '<select data-f="' + i + '" aria-label="Foco" class="pl-fs" style="--c:' + P.FOCOS[focos[i]].c + '">' + App.opts(L.focos.map(k => [k, P.FOCOS[k].t + ', ' + P.FOCOS[k].s.toLowerCase()]), focos[i]) + '</select>') + '</div>'; }).join('') + '</div>' + (n ? '' : '<p class="muted mt">Elige al menos un día.</p>');
      $$('[data-d]', body).forEach(b => b.onclick = () => { sel[+b.dataset.d] = !sel[+b.dataset.d]; asigna(); dib(); }); $$('[data-f]', body).forEach(b => b.onchange = () => { focos[b.dataset.f] = b.value; dib(); }); $$('[data-c]', body).forEach(b => b.onchange = () => { if (b.dataset.c === 'hora') hora = b.value; else if (b.dataset.c === 'dur') dur = +b.value; else lugar = b.value; });
    }; dib();
    UI.modal({ title: 'Armar la semana', size: 'lg', body, actions: [{ label: 'Cancelar' }, { label: 'Crear sesiones', cls: 'btn-primary', onClick: async () => {
      const up = {}; let n = 0; if (sel.some((x, i) => x && !tiene[dias[i]]) && !hora) { UI.toast('Falta la hora', 'warn'); return false; }
      dias.forEach((f, i) => { if (!sel[i] || abre(i)) return; const t = tiene[f], id = t ? t.id : U.uid('pl'), s = P.sesionDe(li, focos[i], dur); up['plan/sesiones/' + id] = Object.assign(s, { por: S.me.nombre, creado: Date.now() }); if (t) { up['entrenamientos/' + id + '/duracion'] = dur; if (!t.tema) up['entrenamientos/' + id + '/tema'] = tema(focos[i]); } else up['entrenamientos/' + id] = { categoria: cat, fecha: f, hora, lugar, duracion: dur, tema: tema(focos[i]), entrenador: S.rol === 'entrenador' ? S.me.nombre : ult.entrenador || '', creado: Date.now() }; n++; });
      if (!n) { UI.toast('Elige al menos un día', 'warn'); return false; } await C.db.update('', up); App.audit('Semana de entrenamiento', App.catName(cat) + ', ' + n + ' sesiones'); UI.toast(plural(n, 'sesión lista', 'sesiones listas'));
    } }] });
  }

  /* ── Editar el plan de una sesión ── */
  function editar(id, alGuardar) {
    const e = Object.assign({ id }, (S.data.entrenamientos || {})[id]), ya = sesion(id), s = JSON.parse(JSON.stringify(ya || P.sesionDe(linea(e.categoria), historia(e.categoria)[0], Math.min(P.LINEAS[linea(e.categoria)].min[1], Math.max(P.LINEAS[linea(e.categoria)].min[0], +e.duracion || P.durDe(linea(e.categoria))))))), body = document.createElement('div'); body.className = 'pl-ed'; s.bloques.forEach(b => { b.ej = [].concat(b.ej || []); });
    const tot = () => s.bloques.reduce((t, b) => t + b.min, 0), de = P.EJ.map(x => [x.id, x.t]).concat(Object.entries(propios()).map(([k, x]) => [k, x.t + ' (propio)']));
    const dib = () => {
      const L = P.LINEAS[s.linea]; body.innerHTML = '<div class="field"><label>Línea</label><select data-k="linea">' + App.opts(Object.entries(P.LINEAS).map(([k, x]) => [k, x.t]), s.linea) + '</select></div><p class="pl-l">Foco del día</p><div class="pl-fo" role="radiogroup" aria-label="Foco del día">' + L.focos.map(f => '<button type="button" role="radio" data-f="' + f + '" aria-checked="' + (f === s.foco) + '" style="--c:' + P.FOCOS[f].c + '"><b>' + P.FOCOS[f].t + '</b><small>' + P.FOCOS[f].s + '</small></button>').join('') + '</div>' +
        '<div class="pl-et"><h4>Bloques</h4><span>' + tot() + ' minutos</span></div>' + tira(s) + s.bloques.map((b, i) => '<div class="pl-b"><div class="pl-bh"><input data-t="' + i + '" value="' + esc(b.t) + '" aria-label="Nombre del bloque"><div class="pl-mn"><button type="button" data-n="' + i + ',-1" aria-label="Un minuto menos">−</button><b>' + b.min + '\'</b><button type="button" data-n="' + i + ',1" aria-label="Un minuto más">+</button></div></div>' +
          (b.tipo === 'agua' ? '' : '<div class="pl-ej">' + b.ej.map((x, j) => ej(x) ? '<span>' + esc(ej(x).t) + '<button type="button" data-q="' + i + ',' + j + '" aria-label="Quitar ' + esc(ej(x).t) + '">✕</button></span>' : '').join('') + '<select data-a="' + i + '" aria-label="Agregar ejercicio">' + App.opts(de.filter(x => !b.ej.includes(x[0])), '', 'Agregar ejercicio') + '</select></div>') +
          '<div class="pl-bo"><button type="button" data-s="' + i + '"' + (i ? '' : ' disabled') + '>Subir</button><button type="button" data-j="' + i + '"' + (i < s.bloques.length - 1 ? '' : ' disabled') + '>Bajar</button><button type="button" data-x="' + i + '">Quitar</button></div></div>').join('') + '<div class="row mt"><button type="button" class="btn btn-ghost" data-m="trabajo">Agregar bloque</button><button type="button" class="btn btn-ghost" data-m="agua">Agregar hidratación</button></div>';
      const otra = (li, f) => { const t = P.sesionDe(li, f, li === s.linea ? tot() : 0); s.linea = li; s.foco = f; s.bloques = t.bloques; dib(); }, B = s.bloques, par = v => v.split(',').map(Number);
      $('[data-k=linea]', body).onchange = ev => { const li = ev.target.value; otra(li, P.LINEAS[li].focos.includes(s.foco) ? s.foco : P.LINEAS[li].focos[0]); }; $$('[data-f]', body).forEach(b => b.onclick = () => otra(s.linea, b.dataset.f)); $$('[data-t]', body).forEach(b => b.oninput = () => { B[b.dataset.t].t = b.value; });
      $$('[data-n]', body).forEach(b => b.onclick = () => { const [i, d] = par(b.dataset.n); B[i].min = Math.max(1, Math.min(90, B[i].min + d)); dib(); $('[data-n="' + b.dataset.n + '"]', body).focus({ preventScroll: true }); }); $$('[data-q]', body).forEach(b => b.onclick = () => { const [i, j] = par(b.dataset.q); B[i].ej.splice(j, 1); dib(); }); $$('[data-a]', body).forEach(b => b.onchange = () => { if (b.value) B[b.dataset.a].ej.push(b.value); dib(); });
      const mv = (i, k) => { const x = B.splice(i, 1)[0]; B.splice(i + k, 0, x); dib(); }; $$('[data-s]', body).forEach(b => b.onclick = () => mv(+b.dataset.s, -1)); $$('[data-j]', body).forEach(b => b.onclick = () => mv(+b.dataset.j, 1)); $$('[data-x]', body).forEach(b => b.onclick = () => { if (B.length > 1) B.splice(+b.dataset.x, 1); dib(); });
      $$('[data-m]', body).forEach(b => b.onclick = () => { B.push(b.dataset.m === 'agua' ? { t: 'Hidratación', min: 3, tipo: 'agua', ej: [], nota: 'Agua y pausa activa.' } : { t: 'Bloque nuevo', min: 10, tipo: 'trabajo', ej: [], nota: '' }); dib(); });
    }; dib();
    UI.modal({ title: 'Plan del ' + U.fdate(e.fecha, 'short'), size: 'lg', body, actions: [{ label: 'Cancelar' }, { label: 'Guardar plan', cls: 'btn-primary', onClick: async () => {
      const t0 = ya ? tema(ya.foco) : '', up = {}; s.bloques.forEach(b => { b.t = b.t.trim() || 'Bloque'; }); up['plan/sesiones/' + id] = Object.assign(s, { por: S.me.nombre, creado: (ya || {}).creado || Date.now() }); up['entrenamientos/' + id + '/duracion'] = tot(); if (!e.tema || e.tema === t0) up['entrenamientos/' + id + '/tema'] = tema(s.foco); await C.db.update('', up); UI.toast('Plan guardado'); if (alGuardar) alGuardar();
    } }] });
  }
  App.plan.editar = editar; App.plan.lineaHTML = lineaHTML; App.plan.elegirLinea = elegirLinea;
})();
