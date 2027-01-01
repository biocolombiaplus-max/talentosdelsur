/* ==========================================================================
   Torneos: crear, mezclar categorías, inscribir atletas y cobrar
   Los costos viven en `tarifas` para que lo deportivo no vea nada económico.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const tipoT = id => CFG.TIPOS_TORNEO.find(t => t.id === id) || { nombre: 'Torneo', color: '#5d6b7a' };
  const badge = t => { const x = tipoT(t.tipo); return '<span class="badge" style="background:' + x.color + '1f;color:' + x.color + '">' + esc(x.nombre) + '</span>'; };
  const cats = t => [].concat(t.categorias || []);
  const tarifa = id => (S.data.tarifas || {})[id] || {};
  const valor = (id, aid) => U.r2((+tarifa(id).costo || 0) * CFG.PERFILES[App.cuenta(aid).perfil].paga.torneo);
  const cargoDe = (id, aid) => (((S.data.cuentas || {})[aid] || {}).cargos || {})['tor-' + id];
  const elegible = (t, a) => t.tipo !== 'evolucion' || C.puedeEvolucion(a.fechaNacimiento);
  const inscritos = t => Object.keys(t.inscritos || {}).map(App.atleta).filter(Boolean).sort((a, b) => a.categoria.localeCompare(b.categoria) || U.fullName(a).localeCompare(U.fullName(b)));
  const sinCobro = t => inscritos(t).filter(a => !cargoDe(t.id, a.id) && valor(t.id, a.id) > 0);
  const get = id => Object.assign({ id }, S.data.torneos[id]);
  const cargo = (t, aid) => ({ tipo: 'torneo', concepto: 'Torneo: ' + t.nombre, monto: valor(t.id, aid), fecha: U.today(), vence: tarifa(t.id).vence || U.today(), torneoId: t.id, creado: Date.now(), por: S.me.nombre });

  App.torneoForm = (t, listo) => {
    const nuevo = !t; t = t || { tipo: 'desarrollo', estado: 'activo', categorias: [] }; const plata = App.can('cobranza', 'e'), tf = tarifa(t.id), sel = new Set(cats(t));
    UI.modal({ title: nuevo ? 'Crear torneo' : 'Editar torneo', size: 'lg', body: UI.formHTML([{ k: 'nombre', l: 'Nombre del torneo', req: true, full: true }, { k: 'tipo', l: 'Tipo', t: 'select', opts: CFG.TIPOS_TORNEO.map(x => [x.id, x.nombre]), ph: false }, { k: 'estado', l: 'Estado', t: 'select', opts: [['activo', 'Activo'], ['finalizado', 'Finalizado']], ph: false }, { k: 'desde', l: 'Empieza', t: 'date' }, { k: 'hasta', l: 'Termina', t: 'date' }, { k: 'sede', l: 'Sede' }, { k: 'cupo', l: 'Cupo de atletas', t: 'number', min: 1 }].concat(plata ? [{ k: 'costo', l: 'Costo por atleta (USD)', t: 'number', min: 0, step: '0.01' }, { k: 'vence', l: 'Fecha límite de pago', t: 'date' }] : [], [{ k: 'notas', l: 'Notas', t: 'textarea', full: true, rows: 2 }]), Object.assign({}, t, tf)) + '<h4 class="sub-t">Categorías que participan</h4><p class="muted mb">Puedes combinar varias. Al inscribir también podrás sumar atletas de otra categoría.</p><div class="chips" id="tc">' + CFG.CATEGORIAS.slice().reverse().map(c => '<label class="chip-opt"><input type="checkbox" value="' + c.id + '"' + (sel.has(c.id) ? ' checked' : '') + '><span>' + esc(c.nombre) + '</span></label>').join('') + '</div>',
      actions: [{ label: 'Cancelar' }].concat(!nuevo ? [{ label: 'Eliminar', cls: 'btn-danger', onClick: async () => { if (Object.keys(t.inscritos || {}).length) { UI.toast('Retira primero a los inscritos, o márcalo como finalizado', 'warn', 5000); return false; } if (!await UI.confirm('¿Eliminar el torneo ' + t.nombre + '?', { danger: true, ok: 'Eliminar' })) return false; await C.db.remove('torneos/' + t.id); App.audit('Eliminó torneo', t.nombre); App.go('torneos'); } }] : [], [{ label: nuevo ? 'Crear torneo' : 'Guardar', cls: 'btn-primary', onClick: async ov => {
        if (!UI.validate(ov)) return false; const d = UI.readForm($('.form-grid', ov)); d.categorias = $$('#tc input:checked', ov).map(i => i.value); const tfn = plata ? { costo: +d.costo || 0, vence: d.vence || null } : null; delete d.costo; delete d.vence; Object.keys(d).forEach(k => { if (d[k] === '') d[k] = null; });
        const id = nuevo ? U.uid('t') : t.id; if (nuevo) await C.db.set('torneos/' + id, Object.assign(d, { creado: Date.now(), por: S.me.nombre })); else await C.db.update('torneos/' + id, d);
        if (tfn) await C.db.set('tarifas/' + id, tfn); App.audit(nuevo ? 'Creó torneo' : 'Editó torneo', d.nombre); UI.toast(nuevo ? 'Torneo creado' : 'Torneo actualizado'); if (listo) setTimeout(() => listo(id), 250); else if (nuevo) App.go('torneos/' + id);
      } }]) });
  };

  /* Inscribe y, si quien lo hace maneja cobranza, crea la deuda de una vez */
  async function inscribir(t, ids) {
    const up = {}, plata = App.can('cobranza', 'e'); let n = 0;
    ids.forEach(aid => { up['torneos/' + t.id + '/inscritos/' + aid] = { fecha: U.today(), por: S.me.nombre }; if (plata && valor(t.id, aid) > 0 && !cargoDe(t.id, aid)) { up['cuentas/' + aid + '/cargos/tor-' + t.id] = cargo(t, aid); n++; } });
    await C.db.update('', up); App.audit('Inscribió en torneo', t.nombre + ': ' + ids.length); UI.toast(ids.length + (ids.length === 1 ? ' atleta inscrito' : ' atletas inscritos') + (n ? ' y ' + n + (n === 1 ? ' cobro creado' : ' cobros creados') : ''));
  }
  async function retirar(t, a) {
    const c = App.can('cobranza', 'e') && cargoDe(t.id, a.id); if (!await UI.confirm('¿Retirar a ' + U.fullName(a) + ' de ' + t.nombre + '?' + (c ? ' También se elimina su cobro de ' + U.money(c.monto) + '; si ya pagó, queda como saldo a favor.' : ''), { danger: true, ok: 'Retirar' })) return;
    const up = { ['torneos/' + t.id + '/inscritos/' + a.id]: null }; if (c) up['cuentas/' + a.id + '/cargos/tor-' + t.id] = null; await C.db.update('', up); App.audit('Retiró de torneo', t.nombre + ': ' + U.fullName(a));
  }
  function elegir(t) {
    const sel = new Set(); let todas = !cats(t).length;
    UI.modal({ title: 'Inscribir en ' + t.nombre, size: 'lg', body: '<div class="row-wrap mb"><input type="search" id="iq" class="search grow" placeholder="Buscar atleta" aria-label="Buscar atleta"><label class="check"><input type="checkbox" id="it"' + (todas ? ' checked' : '') + '><span>Ver todas las categorías</span></label></div><p class="muted mb" id="ic"></p><div class="pick-grid" id="ip"></div>', onOpen(ov) {
      const d = () => { const l = App.activos().filter(a => !(t.inscritos || {})[a.id] && elegible(t, a) && (todas || cats(t).includes(a.categoria)) && App.buscar(a, $('#iq', ov).value)).sort((a, b) => a.categoria.localeCompare(b.categoria)); $('#ic', ov).textContent = sel.size + ' seleccionados' + (t.tipo === 'evolucion' ? '. Evolución: nacidos entre ' + CFG.EVOLUCION.desde + ' y ' + CFG.EVOLUCION.hasta + '.' : ''); $('#ip', ov).innerHTML = l.map(a => '<button type="button" data-i="' + a.id + '" class="' + (sel.has(a.id) ? 'sel' : '') + '"><b>' + (sel.has(a.id) ? '✓' : esc(a.dorsal || '–')) + '</b><span>' + esc(U.fullName(a)) + '<br><small>' + esc(App.catName(a.categoria)) + '</small></span></button>').join('') || App.empty('No hay más atletas para inscribir.'); $$('[data-i]', ov).forEach(b => b.onclick = () => { sel.has(b.dataset.i) ? sel.delete(b.dataset.i) : sel.add(b.dataset.i); d(); }); };
      $('#iq', ov).oninput = d; $('#it', ov).onchange = e => { todas = e.target.checked; d(); }; d();
    }, actions: [{ label: 'Cancelar' }, { label: 'Inscribir', cls: 'btn-primary', onClick: async () => { if (!sel.size) { UI.toast('Selecciona al menos un atleta', 'warn'); return false; } const n = Object.keys(t.inscritos || {}).length + sel.size; if (t.cupo && n > t.cupo && !await UI.confirm('Con estos atletas serían ' + n + ' y el cupo es ' + t.cupo + '. ¿Inscribirlos igual?', { ok: 'Inscribir' })) return false; await inscribir(t, [...sel]); } }] });
  }

  App.views.torneos = {
    title: 'Torneos', mod: 'torneos', sub: 'Inscripción de atletas por competencia',
    render(el, args) {
      const id = args[0], ed = App.can('torneos', 'e'), plata = App.can('cobranza');
      App.setActions(ed && !id ? '<button class="btn btn-primary btn-sm" id="nt">' + ico('plus', 'width:16px') + '<span class="lbl">Crear torneo</span></button>' : ''); if ($('#nt')) $('#nt').onclick = () => App.torneoForm();
      const draw = () => {
        if (id) return detalle();
        const l = App.list('torneos').sort((a, b) => (a.estado === 'finalizado') - (b.estado === 'finalizado') || (a.desde || '').localeCompare(b.desde || ''));
        el.innerHTML = l.length ? '<div class="grid g2">' + l.map(t => { const n = Object.keys(t.inscritos || {}).length, sc = plata ? sinCobro(t).length : 0; return '<a class="card torneo" href="#/torneos/' + t.id + '"><div class="row between">' + badge(t) + '<span class="badge ' + (t.estado === 'finalizado' ? '' : 'b-green') + '">' + (t.estado === 'finalizado' ? 'Finalizado' : 'Activo') + '</span></div><h3>' + esc(t.nombre) + '</h3><p class="muted">' + [t.desde && U.fdate(t.desde, 'short') + (t.hasta ? ' al ' + U.fdate(t.hasta, 'short') : ''), t.sede].filter(Boolean).map(esc).join('. ') + '</p><p class="mt-s">' + (cats(t).map(c => '<span class="badge">' + esc((C.catById(c) || {}).nombre || c) + '</span>').join(' ') || '<span class="badge">Todas las categorías</span>') + '</p><div class="row between mt"><b>' + n + (t.cupo ? ' de ' + t.cupo : '') + (n === 1 ? ' inscrito' : ' inscritos') + '</b>' + (plata ? '<span>' + (sc ? '<span class="badge b-gold">' + sc + ' sin cobrar</span> ' : '') + '<b>' + U.money(tarifa(t.id).costo) + '</b></span>' : '') + '</div></a>'; }).join('') + '</div>' : '<div class="card">' + App.empty('Aún no hay torneos. Crea el primero para inscribir atletas.') + '</div>';
      };
      const detalle = () => {
        if (!(S.data.torneos || {})[id]) { el.innerHTML = '<div class="card">' + App.empty('Este torneo ya no existe.') + '</div>'; return; }
        const t = get(id), l = inscritos(t), sc = plata ? sinCobro(t) : [], tf = tarifa(id), ps = App.list('partidos').filter(p => p.torneoId === id).sort((a, b) => a.fecha.localeCompare(b.fecha));
        el.innerHTML = '<a class="volver" href="#/torneos">Volver a torneos</a><div class="card"><div class="row-wrap">' + badge(t) + cats(t).map(c => '<span class="badge">' + esc((C.catById(c) || {}).nombre || c) + '</span>').join('') + '</div><h3 class="tit">' + esc(t.nombre) + '</h3><p class="muted">' + [t.desde && U.fdate(t.desde, 'short') + (t.hasta ? ' al ' + U.fdate(t.hasta, 'short') : ''), t.sede, plata && 'Cuesta ' + U.money(tf.costo) + ' por atleta' + (tf.vence ? ', hasta el ' + U.fdate(tf.vence) : '')].filter(Boolean).map(esc).join('. ') + '</p>' + (t.notas ? '<p class="mt-s">' + esc(t.notas) + '</p>' : '') + (ed ? '<div class="row-wrap mt"><button class="btn btn-primary" id="ti">Inscribir atletas</button><button class="btn btn-ghost" id="te">Editar torneo</button></div>' : '') + '</div>' +
          (sc.length && App.can('cobranza', 'e') ? '<div class="card aviso mt"><b>' + sc.length + (sc.length === 1 ? ' atleta inscrito no tiene' : ' atletas inscritos no tienen') + ' el cobro del torneo</b><p>' + sc.map(U.fullName).map(esc).join(', ') + '</p><button class="btn btn-primary btn-sm mt-s" id="tg">Generar cobros</button></div>' : '') +
          '<div class="grid g2 mt"><div class="card"><div class="card-hd"><h3>Inscritos</h3><span class="sub">' + l.length + (t.cupo ? ' de ' + t.cupo : '') + '</span></div>' + (l.map(a => { const c = plata && cargoDe(id, a.id), e = c && App.cuenta(a.id).cargos.find(x => x.id === 'tor-' + id); return '<div class="fila"><a class="row grow" href="#/atleta/' + a.id + '">' + App.avatar(a) + '<span class="grow"><b>' + esc(U.fullName(a)) + '</b><small>' + esc(App.catName(a.categoria)) + (cats(t).length && !cats(t).includes(a.categoria) ? ', refuerzo' : '') + '</small></span></a>' + (plata ? '<span class="badge ' + (!c ? '' : e.debe <= 0 ? 'b-green' : 'b-red') + '">' + (!c ? (valor(id, a.id) ? 'Sin cobro' : 'No paga') : e.debe <= 0 ? 'Pagado' : 'Debe ' + U.money(e.debe)) + '</span>' : '') + (ed ? '<button class="icon-btn" data-q="' + a.id + '" aria-label="Retirar a ' + esc(U.fullName(a)) + '">✕</button>' : '') + '</div>'; }).join('') || App.empty('Aún no hay inscritos.')) + '</div>' +
          '<div class="card"><div class="card-hd"><h3>Partidos del torneo</h3></div>' + (ps.map(p => App.evRow(Object.assign({ _t: 'partido' }, p))).join('') || App.empty('No hay partidos. Prográmalos en Partidos y elige este torneo.')) + '</div></div>';
        if (ed) { $('#ti', el).onclick = () => elegir(t); $('#te', el).onclick = () => App.torneoForm(t); }
        if ($('#tg', el)) $('#tg', el).onclick = async () => { const up = {}; sc.forEach(a => { up['cuentas/' + a.id + '/cargos/tor-' + id] = cargo(t, a.id); }); await C.db.update('', up); App.audit('Generó cobros de torneo', t.nombre + ': ' + sc.length); UI.toast('Se generaron ' + sc.length + ' cobros'); };
        $$('[data-q]', el).forEach(b => b.onclick = () => retirar(t, App.atleta(b.dataset.q)));
      };
      draw(); return draw;
    }
  };

  /* Dentro de la ficha: inscribir o crear el torneo sin salir del atleta */
  App.pintarTorneosDe = (box, aid) => {
    const a = App.atleta(aid), ts = App.list('torneos'), mios = ts.filter(t => (t.inscritos || {})[aid]), otros = ts.filter(t => t.estado !== 'finalizado' && !(t.inscritos || {})[aid]), ed = App.can('torneos', 'e'), plata = App.can('cobranza');
    const f = (t, b) => '<div class="fila"><a class="grow" href="#/torneos/' + t.id + '"><b>' + esc(t.nombre) + '</b><small>' + esc(tipoT(t.tipo).nombre) + (plata ? '. ' + (valor(t.id, aid) ? U.money(valor(t.id, aid)) : 'No paga por su perfil') : '') + '</small></a>' + b + '</div>';
    box.innerHTML = '<div class="grid g2"><div class="card"><div class="card-hd"><h3>Inscrito en</h3></div>' + (mios.map(t => f(t, ed ? '<button class="btn btn-ghost btn-sm" data-re="' + t.id + '">Retirar</button>' : '')).join('') || App.empty('No está inscrito en torneos.')) + '</div>' + (ed ? '<div class="card"><div class="card-hd"><h3>Asignar a un torneo</h3><button class="btn btn-ghost btn-sm" id="cn">Crear torneo</button></div>' + (otros.map(t => f(t, elegible(t, a) ? '<button class="btn btn-primary btn-sm" data-in="' + t.id + '">Inscribir</button>' : '<span class="badge">Fuera de edad</span>')).join('') || App.empty('No hay más torneos activos.')) + '</div>' : '') + '</div>';
    $$('[data-in]', box).forEach(b => b.onclick = () => inscribir(get(b.dataset.in), [aid])); $$('[data-re]', box).forEach(b => b.onclick = () => retirar(get(b.dataset.re), a));
    if ($('#cn', box)) $('#cn', box).onclick = () => App.torneoForm(null, id => { const t = get(id); if (elegible(t, a)) inscribir(t, [aid]); else UI.toast('El torneo se creó, pero el atleta está fuera de la edad de Evolución', 'warn', 5000); });
  };
})();
