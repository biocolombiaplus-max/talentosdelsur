/* ==========================================================================
   Inicio del equipo de trabajo. La app revisa sola lo que falta en cada
   módulo y lo muestra como una lista corta: qué pasa y el botón que lo resuelve.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CFG, ROLES } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const n = (k, uno, varios) => k + ' ' + (k === 1 ? uno : varios), dias = k => U.iso(new Date(U.parseDate(U.today()).getTime() + k * 864e5 + 432e5));
  const une = l => l.length > 2 ? l.slice(0, 2).join(', ') + ' y ' + (l.length - 2) + ' más' : l.join(' y '), pila = a => a ? a.nombres.split(' ')[0] + ' ' + a.apellidos.split(' ')[0] : '';
  const misCats = () => { const c = S.me && S.me.categorias; return !c ? [] : Array.isArray(c) ? c : Object.keys(c).map(k => c[k] === true ? k : c[k]); };
  const mia = t => { const m = misCats(); return !m.length || t.categoria === 'todas' || m.includes(t.categoria); };

  /* ───────── Acciones rápidas: las usa Inicio y el buscador ───────── */
  App.acciones = () => {
    const c = App.can, l = [];
    if (c('cobranza', 'e')) l.push(['pago', 'wallet', 'Registrar un pago', () => App.elegirAtleta('¿De quién es el pago?', id => App.abonoForm(id))]);
    if (c('asistencia', 'e') && S.rol !== 'representante') l.push(['asis', 'ok', 'Tomar asistencia', tomar]);
    if (c('atletas', 'e')) l.push(['invite', 'users', 'Inscribir un atleta', () => App.invitar()]);
    if (c('gastos', 'e')) l.push(['gasto', 'receipt', 'Registrar un gasto', () => App.gastoForm()]);
    if (c('inventario')) l.push(['inv', 'box', 'Entregar material', () => { App.ui.inventario.tab = 'material'; App.go('inventario'); }]);
    if (c('partidos', 'e')) l.push(['partido', 'ball', 'Programar un partido', () => App.partidoForm()]);
    if (c('entrenamientos', 'e')) l.push(['sesion', 'train', 'Programar un entrenamiento', () => App.sesionForm()]);
    if (S.rol === 'logistica') l.push(['viaje', 'pin', 'Organizar un viaje', () => { App.ui.grupo.tab = 'viajes'; App.go('grupo'); }]);
    if (c('cobranza', 'e')) l.push(['deuda', 'plus', 'Agregar una deuda', () => App.elegirAtleta('¿A quién le agregas la deuda?', id => App.cargoForm(id))]);
    if (c('cartas', 'e')) l.push(['carta', 'pen', 'Hacer una excusa para estudios', () => App.elegirAtleta('¿Para quién es la excusa?', id => App.nuevaCarta('excusa', [id]))]);
    if (c('documentos', 'e')) l.push(['doc', 'doc', 'Generar un documento', () => App.go('documentos')]);
    if (c('plan')) l.push(['plan', 'plan', c('plan', 'e') ? 'Ver el plan de la semana' : 'Informe de entrenamiento', () => App.go(c('plan', 'e') ? 'plan' : 'plan/informe')]);
    if (c('config', 'e')) l.push(['tasa', 'chart', 'Actualizar la tasa del día', tasa]);
    if (S.rol === 'representante') l.push(['cuenta', 'wallet', 'Reportar un pago', () => App.go('cuenta')]);
    return l;
  };
  function tomar() {
    const h = U.today(), l = App.list('entrenamientos').filter(t => t.fecha <= h && t.fecha >= dias(-7) && mia(t)).sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.hora || '').localeCompare(a.hora || ''));
    if (!l.length) return UI.toast('No hay entrenamientos de esta semana', 'warn'); if (l.filter(t => t.fecha === h).length === 1) return App.asistencia(l[0]);
    UI.modal({ title: '¿Qué entrenamiento?', body: l.slice(0, 12).map(t => '<button type="button" class="fila" data-t="' + t.id + '"><span class="grow"><b>' + esc(App.catName(t.categoria)) + '</b><small>' + (t.fecha === h ? 'Hoy' : U.fdate(t.fecha, 'dm')) + ', ' + esc(t.hora || '') + '. ' + esc(t.tema || '') + '</small></span>' + (t.asistencia ? '<span class="badge b-green">Tomada</span>' : '') + '</button>').join(''), onOpen: (ov, close) => $$('[data-t]', ov).forEach(b => b.onclick = () => { close(); setTimeout(() => App.asistencia(l.find(t => t.id === b.dataset.t)), 260); }) });
  }
  function tasa() {
    UI.modal({ title: 'Tasa del día', size: 'sm', body: UI.formHTML([{ k: 'tasa', l: 'Bolívares por dólar', t: 'number', min: 0, step: '0.0001', im: 'decimal', req: true, full: true, def: App.cfg().tasa || '' }]) + '<p class="muted mt-s">Con ella se calculan los montos en bolívares de recibos, nómina y cobros.</p>', onOpen: ov => setTimeout(() => $('[name=tasa]', ov).focus(), 250),
      actions: [{ label: 'Cancelar' }, { label: 'Guardar tasa', cls: 'btn-primary', onClick: async ov => { const t = UI.readForm(ov).tasa; if (!(t > 0)) { UI.toast('Escribe la tasa', 'warn'); return false; } await C.db.update('config/publico', { tasa: t, tasaFecha: U.today() }); App.audit('Actualizó la tasa', String(t)); UI.toast('Tasa actualizada'); } }] });
  }
  App.tasaForm = tasa;

  /* ───────── Lo que falta por resolver, en orden de urgencia ───────── */
  App.porResolver = () => {
    const c = App.can, h = U.today(), o = [], add = (k, icon, t, d, b, fn, tono) => o.push({ k, icon, t, d, b, fn, tono });
    const prueba = f => { try { f(); } catch (e) { console.warn('Inicio', e); } };
    if (c('cobranza', 'e')) prueba(() => { const r = App.reportes(); if (r.length) add('reportes', 'wallet', n(r.length, 'pago por confirmar', 'pagos por confirmar'), une(r.map(x => pila(App.atleta(x.aid)) + ', ' + U.money(x.monto))), 'Confirmar', () => App.go('cobranza/reportes'), 'ya'); });
    if (c('config') && c('atletas', 'e')) prueba(() => { const f = App.porRevisar(); if (f.length) add('fichas', 'pen', n(f.length, 'ficha por revisar y firmar', 'fichas por revisar y firmar'), une(f.map(pila)), 'Revisar', () => App.go('revisar/' + f[0].id), 'ya'); });
    if (c('asistencia', 'e')) prueba(() => { const l = App.list('entrenamientos').filter(t => t.fecha < h && t.fecha >= dias(-3) && !Object.keys(t.asistencia || {}).length && mia(t)).sort((a, b) => b.fecha.localeCompare(a.fecha)); if (l.length) add('asis', 'ok', n(l.length, 'entrenamiento sin asistencia', 'entrenamientos sin asistencia'), une(l.map(t => App.catName(t.categoria))), 'Tomarla', () => App.asistencia(l[0]), 'ya'); });
    prueba(() => { const l = App.list('partidos').filter(p => p.estado !== 'finalizado' && p.fecha >= h && p.fecha <= dias(7) && !Object.keys(p.convocados || {}).length && App.puedeConvocar(p)).sort((a, b) => a.fecha.localeCompare(b.fecha)); if (l.length) add('conv', 'ball', 'Falta la convocatoria', une(l.map(p => 'Contra ' + p.rival + ', ' + U.fdate(p.fecha, 'dm'))), 'Convocar', () => App.convocatoria(l[0]), 'ya'); });
    if (c('cobranza', 'e')) prueba(() => { const g = App.sinGenerar(); if (g.n) add('mes', 'cal', 'Mensualidades de ' + U.MESES[new Date().getMonth()].toLowerCase(), 'Falta cobrarlas a ' + n(g.n, 'atleta', 'atletas') + ', ' + U.money(g.t), 'Generar', () => App.generarMes()); });
    if (c('cartas', 'e')) prueba(() => { const k = App.cartasPorFirmar().length; if (k) add('cartas', 'pen', n(k, 'documento espera', 'documentos esperan') + ' la firma del club', 'Excusas, permisos y constancias', 'Firmar', () => App.go('cartas')); });
    if (c('gastos', 'e')) prueba(() => { const k = App.fijosVencidos(); if (k) add('fijos', 'receipt', n(k, 'gasto fijo vencido', 'gastos fijos vencidos'), 'Regístralo al pagarlo', 'Pagar', () => { App.ui.gastos.tab = 'mes'; App.go('gastos'); }); });
    if (c('nomina', 'e')) prueba(() => { const k = App.nominaPendientes(); if (k) add('nomina', 'team', n(k, 'persona pendiente', 'personas pendientes') + ' en nómina', 'Falta aprobar su ficha o su pago mensual', 'Revisar', () => { App.ui.nomina.tab = 'personal'; App.go('nomina'); }); });
    if (c('inventario', 'e')) prueba(() => { const k = App.invAvisos(); if (k) add('inv', 'box', n(k, 'entrega de material atrasada', 'entregas de material atrasadas'), 'Ya debían estar en el depósito', 'Ver', () => { App.ui.inventario.tab = 'prestado'; App.go('inventario'); }); });
    if (c('config', 'e')) prueba(() => { const g = App.cfg(); if (!+g.tasa || (g.tasaFecha && g.tasaFecha < dias(-1))) add('tasa', 'chart', +g.tasa ? 'Actualiza la tasa del día' : 'Escribe la tasa del día', +g.tasa ? 'La última es del ' + U.fdate(g.tasaFecha, 'dm') : 'Se usa en recibos, nómina y cobros', 'Escribir', tasa); });
    if (c('cobranza', 'e')) prueba(() => { const l = App.activos().map(a => [a, App.cuenta(a.id)]).filter(x => x[1].mora > 0).sort((a, b) => b[1].mora - a[1].mora); if (l.length) add('mora', 'alert', n(l.length, 'atleta con pagos vencidos', 'atletas con pagos vencidos'), 'Suman ' + U.money(l.reduce((t, x) => t + x[1].mora, 0)), 'Recordar', () => App.go(c('config') ? 'cobranza/avisos' : 'cobranza')); });
    if (c('atletas', 'e')) prueba(() => { const l = App.cumples(0).filter(x => !x.listo && x.tel); if (l.length) add('cumple', 'gift', n(l.length, 'cumpleaños', 'cumpleaños') + ' por felicitar', une(l.map(x => x.nombre.split(' ')[0])), 'Felicitar', () => App.go('cumples')); });
    return o;
  };

  /* ───────── Pantalla ───────── */
  const saludo = () => { const k = new Date().getHours(); return k < 12 ? 'Buenos días' : k < 19 ? 'Buenas tardes' : 'Buenas noches'; };
  let dia = '', todo = false;
  function finanzas() {
    const mv = App.list('movimientos'), hoy = new Date(), ms = [5, 4, 3, 2, 1, 0].map(k => U.ym(new Date(hoy.getFullYear(), hoy.getMonth() - k, 1))), suma = (ym, t) => mv.filter(m => m.tipo === t && (m.fecha || '').slice(0, 7) === ym).reduce((s, m) => s + (+m.monto || 0), 0);
    const v = ms.map(ym => suma(ym, 'ingreso')), mx = Math.max(1, ...v), e = App.activos().map(a => App.cuenta(a.id)), debe = e.reduce((t, x) => t + x.debe, 0), mora = e.reduce((t, x) => t + x.mora, 0), dia = e.filter(x => x.debe <= 0).length;
    return '<a class="hoy-fin" href="#/cobranza/caja"><span>Recaudado en ' + U.MESES[hoy.getMonth()].toLowerCase() + '</span><strong>' + U.money(v[5]) + '</strong><div class="hoy-bar" role="img" aria-label="Ingresos de los últimos seis meses: ' + ms.map((m, i) => U.ymLabel(m) + ' ' + U.money(v[i])).join(', ') + '">' + ms.map((m, i) => '<i' + (i === 5 ? ' class="on"' : '') + '><em>' + (v[i] ? Math.round(v[i]) : '') + '</em><b style="height:calc((100% - 48px) * ' + Math.max(.03, v[i] / mx).toFixed(3) + ')"></b><small>' + U.MESES[+m.slice(5) - 1].slice(0, 3) + '</small></i>').join('') + '</div><dl><div><dt>Por cobrar</dt><dd>' + U.money(debe) + '</dd></div><div><dt>Vencido</dt><dd class="' + (mora ? 'v' : '') + '">' + U.money(mora) + '</dd></div><div><dt>Al día</dt><dd>' + dia + ' de ' + e.length + '</dd></div></dl></a>';
  }
  function siguiente() {
    const e = App.nextEvents(null, 30).filter(mia)[0]; if (!e) return ''; const ent = e._t === 'entreno', d = U.parseDate(e.fecha), h = U.today(), cu = e.fecha === h ? 'Hoy' : e.fecha === dias(1) ? 'Mañana' : U.DIAS[d.getDay()] + ' ' + U.fdate(e.fecha, 'dm'), as = App.can('asistencia', 'e');
    const si = Object.values(e.confirmados || {}).filter(x => x === 'si').length, cv = Object.keys(e.convocados || {}).length;
    return '<div class="hoy-sig"><span>' + (ent ? 'Próximo entrenamiento' : 'Próximo partido') + '</span><strong>' + cu + (e.hora ? ', ' + esc(e.hora) : '') + '</strong><p><b>' + esc(ent ? e.tema || 'Entrenamiento' : 'Contra ' + e.rival) + '</b>' + esc(App.catName(e.categoria)) + '. ' + esc((ent ? e.lugar : e.sede) || '') + '</p><p class="c">' + (ent ? (si ? n(si, 'atleta confirmó', 'atletas confirmaron') : 'Nadie ha confirmado todavía') : cv ? n(cv, 'convocado', 'convocados') : 'Aún sin convocatoria') + '</p><div class="row-wrap">' + (ent && as ? '<button class="btn btn-claro" data-sg="asis">Asistencia</button>' : '') + (ent && App.can('plan') ? '<a class="btn btn-linea" href="#/plan/sesion/' + e.id + '">Ver el plan</a>' : '') + (!ent ? '<a class="btn btn-claro" href="#/partidos">Ver el partido</a>' : '') + '</div></div>';
  }
  App.views.dashboard = {
    title: 'Inicio', mod: 'dashboard', sub: () => U.fdate(U.today(), 'long'),
    render(el) {
      let tareas = [], acc = [], sg = null;
      const draw = () => {
        const plata = App.can('cobranza'), ath = App.can('atletas'); tareas = App.porResolver(); acc = App.acciones(); sg = App.nextEvents(null, 30).filter(mia)[0];
        const ver = todo ? tareas : tareas.slice(0, 5), ev = App.nextEvents(null, 200), sem = [0, 1, 2, 3, 4, 5, 6].map(dias), de = f => ev.filter(x => x.fecha === f); if (!sem.includes(dia)) dia = sem.find(f => de(f).length) || sem[0];
        const act = ath ? App.activos() : [], cu = ath ? App.cumples(30) : [], cats = CFG.CATEGORIAS.map(k => [k, act.filter(a => a.categoria === k.id).length]).filter(x => x[1]).reverse(), mx = Math.max(1, ...cats.map(x => x[1]));
        el.innerHTML = '<div class="hoy-hd"><h1>' + saludo() + ', ' + esc((S.me.nombre || '').split(' ')[0]) + '</h1><p>' + (tareas.length ? (tareas.length === 1 ? 'Tienes un asunto por resolver.' : 'Tienes ' + tareas.length + ' asuntos por resolver.') : 'Todo está al día.') + '</p></div>' +
          '<div class="hoy-acc">' + acc.slice(0, 4).map((x, i) => '<button type="button" data-q="' + x[0] + '">' + ico(x[1]) + '<span>' + x[2] + '</span></button>').join('') + '</div>' +
          '<div class="hoy-dos"><section class="card hoy-t"><div class="card-hd"><h3>Por resolver</h3>' + (tareas.length > 5 ? '<button class="lnk" data-todo>' + (todo ? 'Ver menos' : 'Ver los ' + tareas.length) + '</button>' : '') + '</div>' + (ver.map(t => '<button type="button" class="hoy-f ' + (t.tono || '') + '" data-tk="' + t.k + '"><i>' + ico(t.icon) + '</i><span class="grow"><b>' + esc(t.t) + '</b><small>' + esc(t.d) + '</small></span><em>' + t.b + '</em></button>').join('') || '<div class="hoy-ok">' + ico('ok') + '<b>No hay nada pendiente</b><span>Cuando algo necesite atención, aparece aquí solo.</span></div>') + '</section>' + (plata ? finanzas() : siguiente()) + '</div>' +
          '<section class="card mt"><div class="card-hd"><h3>Esta semana</h3><a href="#/partidos">Calendario</a></div><div class="hoy-sem" role="tablist">' + sem.map(f => { const d = U.parseDate(f), k = de(f); return '<button type="button" role="tab" aria-selected="' + (f === dia) + '" data-dia="' + f + '"><small>' + U.DIAS[d.getDay()].slice(0, 3) + '</small><b>' + d.getDate() + '</b><i>' + (k.some(x => x._t === 'partido') ? '<u class="p"></u>' : '') + (k.some(x => x._t === 'entreno') ? '<u></u>' : '') + '</i></button>'; }).join('') + '</div>' + (de(dia).map(App.evRow).join('') || App.empty('No hay actividades este día.')) + '</section>' +
          (ath ? (App.can('nutricion') ? App.nutriResumen() : '') + '<div class="grid g2 mt"><section class="card"><div class="card-hd"><h3>' + n(act.length, 'atleta activo', 'atletas activos') + '</h3><a href="#/atletas">Ver todos</a></div>' + (cats.map(([k, t]) => '<a class="barra" href="#/atletas/cat-' + k.id + '"><span>' + esc(C.catLabel(k.id)) + '</span><i><b style="width:' + t / mx * 100 + '%"></b></i><em>' + t + '</em></a>').join('') || App.empty('Aún no hay atletas activos.')) + '</section><section class="card"><div class="card-hd"><h3>Próximos cumpleaños</h3><a href="#/cumples">Ver todos</a></div>' + (cu.slice(0, 5).map(App.cumpleRow).join('') || App.empty('Nadie cumple años en los próximos 30 días.')) + '</section></div>' : '');
        if (ath) App.cumpleBind(el);
        $$('[data-q]', el).forEach(b => b.onclick = () => acc.find(x => x[0] === b.dataset.q)[3]());
        $$('[data-tk]', el).forEach(b => b.onclick = () => tareas.find(x => x.k === b.dataset.tk).fn());
        $$('[data-dia]', el).forEach(b => b.onclick = () => { dia = b.dataset.dia; draw(); });
        if ($('[data-todo]', el)) $('[data-todo]', el).onclick = () => { todo = !todo; draw(); };
        if ($('[data-sg]', el)) $('[data-sg]', el).onclick = () => App.asistencia(sg);
      };
      draw(); return draw;
    }
  };
})();
