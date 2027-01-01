/* ==========================================================================
   Cobranza: deudas, pagos, mensualidades, reportes de las familias y caja
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CAT, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  App.cuenta = id => C.estadoCuenta((S.data.cuentas || {})[id]);
  App.reportes = () => { const o = []; Object.entries(S.data.reportesPago || {}).forEach(([aid, l]) => U.list(l).forEach(r => { if (r.estado === 'pendiente') o.push(Object.assign({ aid }, r)); })); return o.sort((a, b) => b.creado - a.creado); };
  const nom = id => { const a = App.atleta(id); return a ? U.fullName(a) : 'Atleta'; };
  const EST = { pagado: ['Pagado', 'b-green'], mora: ['Vencido', 'b-red'], abonado: ['Abonado', 'b-gold'], pendiente: ['Pendiente', ''] };
  const bs = n => 'Bs. ' + (+n || 0).toLocaleString(CFG.LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ───────── Agregar deuda ───────── */
  App.cargoForm = (id, c) => {
    const nuevo = !c;
    UI.modal({ title: (nuevo ? 'Agregar deuda a ' : 'Editar deuda de ') + nom(id), body: UI.formHTML([
      { k: 'tipo', l: 'Tipo', t: 'select', opts: CAT.CARGOS, ph: false }, { k: 'monto', l: 'Monto (USD)', t: 'number', min: 0, step: '0.01', req: true },
      { k: 'concepto', l: 'Concepto', full: true, req: true, ph: 'Ej: mensualidad de octubre 2026' }, { k: 'fecha', l: 'Fecha', t: 'date', def: U.today(), req: true }, { k: 'vence', l: 'Vence', t: 'date', def: U.today(), req: true }], c || {}),
      actions: [{ label: 'Cancelar' }, { label: nuevo ? 'Agregar deuda' : 'Guardar', cls: 'btn-primary', onClick: async ov => {
        if (!UI.validate(ov)) return false; const d = UI.readForm(ov); d.monto = U.r2(d.monto); if (!(d.monto > 0)) { UI.toast('El monto debe ser mayor que cero', 'warn'); return false; }
        if (nuevo) await C.db.set('cuentas/' + id + '/cargos/' + U.uid('c'), Object.assign(d, { creado: Date.now(), por: S.me.nombre })); else await C.db.update('cuentas/' + id + '/cargos/' + c.id, d);
        App.audit(nuevo ? 'Agregó deuda' : 'Editó deuda', nom(id) + ': ' + d.concepto + ' ' + U.money(d.monto)); UI.toast(nuevo ? 'Deuda agregada' : 'Deuda actualizada');
      } }] });
  };

  /* ───────── Registrar pago ───────── */
  App.guardarAbono = async (id, d) => {
    const n = await C.db.next('config/privado/reciboUltimo', 0), k = U.uid('p'), por = S.me.nombre, creado = Date.now();
    const ab = Object.assign({}, d, { recibo: 'R-' + String(n).padStart(4, '0'), creado, por });
    await C.db.update('', { ['cuentas/' + id + '/abonos/' + k]: ab, ['finanzas/movimientos/ab-' + id + '-' + k]: { tipo: 'ingreso', concepto: 'Pago de atletas', detalle: nom(id) + ': ' + (d.detalle || 'Abono a cuenta'), monto: d.monto, fecha: d.fecha, metodo: d.metodo, referencia: d.referencia || null, atletaId: id, creado, por } });
    App.audit('Registró pago', nom(id) + ' ' + U.money(d.monto) + ' ' + ab.recibo); return Object.assign({ id: k }, ab);
  };
  App.abonoForm = (id, pre, listo) => {
    const e = App.cuenta(id), cfg = App.cfg(); pre = pre || {}; const sel = new Set(e.pendientes.filter(c => c.estado === 'mora').map(c => c.id)); if (!sel.size && e.pendientes[0]) sel.add(e.pendientes[0].id);
    const suma = () => U.r2(e.pendientes.filter(c => sel.has(c.id)).reduce((t, c) => t + c.debe, 0));
    UI.modal({
      title: 'Registrar pago de ' + nom(id),
      body: (e.pendientes.length ? '<p class="muted mb">Marca lo que está pagando.</p><div class="pend">' + e.pendientes.map(c => '<label><input type="checkbox" value="' + c.id + '"' + (sel.has(c.id) ? ' checked' : '') + '><span class="grow"><b>' + esc(c.concepto) + '</b><small>Vence ' + U.fdate(c.vence || c.fecha) + '</small></span><b class="' + (c.estado === 'mora' ? 'mal' : '') + '">' + U.money(c.debe) + '</b></label>').join('') + '</div>' : '<p class="muted mb">No tiene deudas. El pago queda como saldo a favor.</p>') +
        '<div id="pf" class="mt">' + UI.formHTML([{ k: 'metodo', l: 'Medio de pago', t: 'select', opts: CAT.PAGO, req: true }, { k: 'fecha', l: 'Fecha del pago', t: 'date', def: U.today(), max: U.today(), req: true }, { k: 'montoBs', l: 'Monto en bolívares', t: 'number', step: '0.01', min: 0 }, { k: 'tasa', l: 'Tasa (Bs. por USD)', t: 'number', step: '0.0001', min: 0, def: cfg.tasa || '' }, { k: 'monto', l: 'Monto en USD', t: 'number', step: '0.01', min: 0, def: suma() || '', req: true }, { k: 'referencia', l: 'Referencia' }], pre) + '</div>',
      onOpen(ov) {
        const f = n => $('#pf [name=' + n + ']', ov), m = f('metodo');
        const vb = () => { const b = CAT.PAGO_BS.includes(m.value); ['montoBs', 'tasa'].forEach(n => f(n).closest('.field').classList.toggle('hidden', !b)); }; vb(); m.onchange = vb;
        const conv = () => { if (+f('montoBs').value && +f('tasa').value) f('monto').value = U.r2(+f('montoBs').value / +f('tasa').value); }; f('montoBs').oninput = f('tasa').oninput = conv;
        $$('.pend input', ov).forEach(i => i.onchange = () => { if (i.checked) sel.add(i.value); else sel.delete(i.value); if (!pre.monto && !+f('montoBs').value) f('monto').value = suma() || ''; });
      },
      actions: [{ label: 'Cancelar' }, { label: 'Registrar pago', cls: 'btn-primary', onClick: async ov => {
        if (!UI.validate($('#pf', ov))) return false; const d = UI.readForm($('#pf', ov)); d.monto = U.r2(d.monto); if (!(d.monto > 0)) { UI.toast('El monto debe ser mayor que cero', 'warn'); return false; }
        if (!CAT.PAGO_BS.includes(d.metodo) || !d.montoBs) { delete d.montoBs; delete d.tasa; } if (!d.referencia) delete d.referencia;
        let q = d.monto; const ap = {}, det = []; e.pendientes.filter(c => sel.has(c.id)).forEach(c => { const x = Math.min(q, c.debe); if (x > 0) { ap[c.id] = U.r2(x); q = U.r2(q - x); det.push(c.concepto); } });
        d.aplica = ap; d.detalle = det.join(', ') || 'Abono a cuenta';
        const ab = await App.guardarAbono(id, d); if (listo) await listo(ab); setTimeout(() => reciboListo(id, ab), 250);
      } }]
    });
  };
  function reciboListo(id, ab) {
    UI.modal({ title: 'Pago registrado', size: 'sm', body: '<p style="line-height:1.6">' + esc(nom(id)) + ' pagó <b>' + U.money(ab.monto) + '</b>. Recibo <b>' + ab.recibo + '</b>. Saldo pendiente: <b>' + U.money(App.cuenta(id).debe) + '</b>.</p>', actions: [{ label: 'Descargar recibo', onClick: async () => { await recibo(id, ab); return false; } }, { label: 'Enviar por WhatsApp', cls: 'btn-wa', onClick: () => recibo(id, ab, true) }] });
  }
  async function recibo(id, ab, wa) {
    const a = App.atleta(id), cta = (S.data.cuentas || {})[id], b = await C.PDF.blob('recibo', a, { abono: ab, cta }), n = 'Recibo_' + ab.recibo + '.pdf';
    if (wa) return C.Share.sharePdf(b, n, 'Hola' + (a.repNombre ? ', ' + a.repNombre.split(' ')[0] : '') + '. Recibimos el pago de ' + U.money(ab.monto) + ' de ' + U.fullName(a) + ' (' + ab.detalle + '). Recibo ' + ab.recibo + '. Gracias.\n' + CFG.CLUB.nombreCorto, a.repTelefono || a.telefono);
    U.saveBlob(b, n);
  }
  App.recibo = recibo;
  App.recordar = id => {
    const a = App.atleta(id), e = App.cuenta(id), cfg = App.cfg();
    U.wa(a.repTelefono || a.telefono, 'Hola' + (a.repNombre ? ', ' + a.repNombre.split(' ')[0] : '') + '. Le escribimos de *' + CFG.CLUB.nombreCorto + '*.\n\nLa cuenta de *' + U.fullName(a) + '* tiene pendiente:\n' + e.pendientes.map(c => '• ' + c.concepto + ': ' + U.money(c.debe)).join('\n') + '\n\n*Total: ' + U.money(e.debe) + '*' + (cfg.cuentaPago ? '\n\n' + cfg.cuentaPago : '') + '\n\nSi ya pagó, envíenos la referencia. Gracias.');
  };

  /* ───────── Cuenta dentro de la ficha ───────── */
  App.tablaCargos = (e, acc) => e.cargos.length ? '<div class="lista">' + e.cargos.slice().reverse().map(c => '<div class="fila"><span class="grow"><b>' + esc(c.concepto) + '</b><small>Vence ' + U.fdate(c.vence || c.fecha) + (c.pagado > 0 && c.debe > 0 ? '. Abonó ' + U.money(c.pagado) : '') + '</small></span><span class="badge ' + EST[c.estado][1] + '">' + EST[c.estado][0] + '</span><b class="monto">' + U.money(c.debe > 0 ? c.debe : c.monto) + '</b>' + (acc ? '<button class="icon-btn" data-ec="' + c.id + '" aria-label="Editar ' + esc(c.concepto) + '">✎</button><button class="icon-btn" data-bc="' + c.id + '" aria-label="Eliminar ' + esc(c.concepto) + '">✕</button>' : '') + '</div>').join('') + '</div>' : App.empty('Sin deudas registradas.');
  App.pintarCuenta = (box, id) => {
    const cta = (S.data.cuentas || {})[id] || {}, e = App.cuenta(id), pf = CFG.PERFILES[e.perfil], ed = App.can('cobranza', 'e');
    box.innerHTML = '<div class="grid g2"><div class="card"><div class="card-hd"><h3>Deudas y cargos</h3><button class="btn btn-ghost btn-sm" id="rc">Recordar por WhatsApp</button></div>' + App.tablaCargos(e, ed) + '</div>' +
      '<div class="grid" style="align-content:start"><div class="card"><div class="card-hd"><h3>Perfil económico</h3>' + (ed ? '<button class="btn btn-ghost btn-sm" id="cp">Cambiar</button>' : '') + '</div>' + App.perfilBadge(e.perfil) + '<p class="muted mt-s">' + pf.desc + ((cta.perfil || {}).ayuda ? ' Ayuda: ' + esc(cta.perfil.ayuda) + '.' : '') + '</p></div>' +
      '<div class="card"><div class="card-hd"><h3>Pagos recibidos</h3><span class="sub">' + U.money(e.pagado) + '</span></div>' + (e.abonos.length ? '<div class="lista">' + e.abonos.slice().reverse().map(a => '<div class="fila"><span class="grow"><b>' + U.money(a.monto) + '</b><small>' + U.fdate(a.fecha) + ', ' + esc(a.metodo) + (a.referencia ? ' ref. ' + esc(a.referencia) : '') + '. ' + esc(a.detalle || '') + '</small></span><button class="btn btn-ghost btn-sm" data-r="' + a.id + '">' + esc(a.recibo) + '</button>' + (ed ? '<button class="icon-btn" data-ba="' + a.id + '" aria-label="Anular ' + esc(a.recibo) + '">✕</button>' : '') + '</div>').join('') + '</div>' : App.empty('Aún no hay pagos.')) + '</div></div></div>';
    $('#rc', box).onclick = () => e.debe > 0 ? App.recordar(id) : UI.toast('No tiene deudas pendientes');
    if ($('#cp', box)) $('#cp', box).onclick = () => cambiarPerfil(id, cta.perfil || {});
    $$('[data-ec]', box).forEach(b => b.onclick = () => App.cargoForm(id, e.cargos.find(c => c.id === b.dataset.ec)));
    $$('[data-bc]', box).forEach(b => b.onclick = async () => { const c = e.cargos.find(x => x.id === b.dataset.bc); if (!await UI.confirm('¿Eliminar "' + c.concepto + '" por ' + U.money(c.monto) + '?' + (c.pagado > 0 ? ' Lo ya abonado quedará como saldo a favor o cubrirá otra deuda.' : ''), { danger: true, ok: 'Eliminar' })) return; await C.db.remove('cuentas/' + id + '/cargos/' + c.id); App.audit('Eliminó deuda', nom(id) + ': ' + c.concepto + ' ' + U.money(c.monto)); });
    $$('[data-ba]', box).forEach(b => b.onclick = async () => { const a = e.abonos.find(x => x.id === b.dataset.ba); if (!await UI.confirm('¿Anular el recibo ' + a.recibo + ' por ' + U.money(a.monto) + '? La deuda vuelve a quedar pendiente y sale de la caja.', { danger: true, ok: 'Anular pago' })) return; await C.db.update('', { ['cuentas/' + id + '/abonos/' + a.id]: null, ['finanzas/movimientos/ab-' + id + '-' + a.id]: null }); App.audit('Anuló pago', nom(id) + ' ' + a.recibo + ' ' + U.money(a.monto)); });
    $$('[data-r]', box).forEach(b => b.onclick = () => recibo(id, e.abonos.find(x => x.id === b.dataset.r)));
  };
  function cambiarPerfil(id, p) {
    UI.modal({ title: 'Perfil económico de ' + nom(id), body: '<div class="perfiles">' + Object.entries(CFG.PERFILES).map(([k, x]) => '<label class="perfil"><input type="radio" name="perfil" value="' + k + '"' + (k === (p.tipo || 'regular') ? ' checked' : '') + '><span><b>' + x.nombre + '</b>' + x.desc + '</span></label>').join('') + '</div><div class="field mt"><label>Ayuda que recibe (becados)</label><input id="ay" value="' + esc(p.ayuda || '') + '"></div><p class="muted mt">El cambio aplica a los cobros nuevos. Las deudas que ya existen no se modifican.</p>',
      actions: [{ label: 'Cancelar' }, { label: 'Guardar perfil', cls: 'btn-primary', onClick: async ov => { const t = $('[name=perfil]:checked', ov).value; await C.db.set('cuentas/' + id + '/perfil', { tipo: t, ayuda: $('#ay', ov).value.trim() || null, desde: U.today() }); App.audit('Cambió perfil económico', nom(id) + ': ' + CFG.PERFILES[t].nombre); UI.toast('Perfil actualizado'); } }] });
  }

  /* ───────── Mensualidades del mes ───────── */
  App.generarMes = () => generar();
  App.sinGenerar = () => { const cfg = App.cfg(); return +cfg.mensualidad ? window.CALCULO.mensualidades({ atletas: S.data.atletas, cuentas: S.data.cuentas, cfg, perfiles: CFG.PERFILES, ym: U.ym(), por: '', ahora: Date.now() }) : { n: 0, t: 0 }; };
  function generar() {
    const cfg = App.cfg(), val = +cfg.mensualidad || 0; if (!val) return UI.modal({ title: 'Falta el valor de la mensualidad', size: 'sm', body: '<p>Escríbelo en Configuración y vuelve a generar los cobros.</p>', actions: [{ label: 'Ir a Configuración', cls: 'btn-primary', onClick: () => App.go('config') }] });
    const now = new Date(), ops = [-1, 0, 1].map(n => U.ym(new Date(now.getFullYear(), now.getMonth() + n, 1)));
    const plan = ym => window.CALCULO.mensualidades({ atletas: S.data.atletas, cuentas: S.data.cuentas, cfg, perfiles: CFG.PERFILES, ym, por: S.me.nombre, ahora: Date.now() });
    UI.modal({ title: 'Generar mensualidades', body: '<div class="field"><label>Mes</label><select id="gm">' + App.opts(ops.map(k => [k, U.ymLabel(k)]), ops[1]) + '</select></div><div id="gr" class="mt"></div>',
      onOpen(ov) { const d = () => { const p = plan($('#gm', ov).value); $('#gr', ov).innerHTML = '<p style="line-height:1.7"><b>' + p.n + '</b> atletas recibirán el cobro, por un total de <b>' + U.money(p.t) + '</b>.<br><span class="muted">' + p.ya + ' ya lo tenían. ' + p.libre + ' no pagan mensualidad por ser becados o exonerados.</span></p>'; }; $('#gm', ov).onchange = d; d(); },
      actions: [{ label: 'Cancelar' }, { label: 'Generar cobros', cls: 'btn-primary', onClick: async ov => { const ym = $('#gm', ov).value, p = plan(ym); if (!p.n) { UI.toast('No hay cobros nuevos para ese mes', 'warn'); return false; } await C.db.update('', p.up); App.audit('Generó mensualidades', U.ymLabel(ym) + ': ' + p.n); UI.toast('Se generaron ' + p.n + ' cobros'); } }] });
  }

  /* ═══════════════════════ COBRANZA ═══════════════════════ */
  const ui = App.ui.cobranza = { q: '', cat: '', mes: U.ym() };
  App.views.cobranza = {
    title: 'Cobranza', mod: 'cobranza', sub: 'Deudas, pagos y caja en USD',
    render(el, args) {
      let tab = args[0] || 'deudas'; const ed = App.can('cobranza', 'e');
      App.setActions(ed ? '<button class="btn btn-ghost btn-sm" id="gen" aria-label="Generar mensualidades">' + ico('cal', 'width:16px') + '<span class="lbl">Generar mensualidades</span></button><button class="btn btn-primary btn-sm" id="np">' + ico('plus', 'width:16px') + '<span class="lbl">Registrar pago</span></button>' : '');
      if (ed) { $('#gen').onclick = generar; $('#np').onclick = () => App.elegirAtleta('¿De quién es el pago?', id => App.abonoForm(id)); }
      const draw = () => {
        const f = document.activeElement && document.activeElement.id === 'cq'; const act = App.activos().map(a => ({ a, e: App.cuenta(a.id) })), rep = App.reportes();
        el.innerHTML = '<div class="tabs">' + [['deudas', 'Por cobrar', act.filter(x => x.e.debe > 0).length], ['reportes', 'Pagos por confirmar', rep.length], ['caja', 'Caja', '']].concat(ed && App.can('config') ? [['avisos', 'Automáticos', '']] : []).map(t => '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + ' <span class="dim">' + t[2] + '</span></button>').join('') + '</div><div id="cb"></div>';
        $$('[data-t]', el).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); }); const on = $('.tabs .on', el); on.parentNode.scrollLeft = on.offsetLeft - 60; const box = $('#cb', el);
        if (tab === 'avisos' && ed && App.can('config')) App.pintarCobros(box, () => { if (tab === 'avisos' && box.isConnected) draw(); });
        else if (tab === 'deudas') {
          const s = k => act.reduce((t, x) => t + x.e[k], 0), l = act.filter(x => x.e.debe > 0 && (!ui.cat || x.a.categoria === ui.cat) && App.buscar(x.a, ui.q)).sort((x, y) => y.e.mora - x.e.mora || y.e.debe - x.e.debe);
          box.innerHTML = '<div class="grid g3">' + App.kpi('Total por cobrar', U.money(s('debe')), act.filter(x => x.e.debe > 0).length + ' atletas', 'wallet', '#8a6d00') + App.kpi('Vencido', U.money(s('mora')), act.filter(x => x.e.mora > 0).length + ' atletas', 'alert', '#b42318') + App.kpi('Al día', act.filter(x => x.e.debe <= 0).length, 'de ' + act.length + ' atletas activos', 'shield', '#0f7031') + '</div><div class="filters mt"><input type="search" class="search" id="cq" placeholder="Buscar atleta o representante" aria-label="Buscar" value="' + esc(ui.q) + '"><select id="cc" aria-label="Categoría">' + App.opts(App.catOpts(), ui.cat, 'Todas las categorías') + '</select></div>' +
            (l.length ? '<div class="card lista">' + l.map(x => '<div class="fila"><a class="grow row" href="#/atleta/' + x.a.id + '/cuenta">' + App.avatar(x.a) + '<span class="grow"><b>' + esc(U.fullName(x.a)) + '</b><small>' + debeDesde(x.e) + '</small></span></a><span class="saldo ' + (x.e.mora > 0 ? 'mal' : 'med') + '">' + U.money(x.e.debe) + '</span>' + (ed ? '<span class="row acc"><button class="btn btn-primary btn-sm" data-p="' + x.a.id + '">Cobrar</button><button class="btn btn-ghost btn-sm solo-pc" data-d="' + x.a.id + '">Agregar deuda</button><button class="icon-btn" data-w="' + x.a.id + '" aria-label="Recordar por WhatsApp">' + ico('wa', 'width:17px') + '</button></span>' : '') + '</div>').join('') + '</div>' : '<div class="card">' + App.empty('No hay deudas con esos filtros.') + '</div>');
          const q = $('#cq', box); q.oninput = U.debounce(() => { ui.q = q.value; draw(); }, 250); if (f) { q.focus(); q.setSelectionRange(9999, 9999); } $('#cc', box).onchange = e => { ui.cat = e.target.value; draw(); };
          $$('[data-p]', box).forEach(b => b.onclick = () => App.abonoForm(b.dataset.p)); $$('[data-d]', box).forEach(b => b.onclick = () => App.cargoForm(b.dataset.d)); $$('[data-w]', box).forEach(b => b.onclick = () => App.recordar(b.dataset.w));
        } else if (tab === 'reportes') {
          box.innerHTML = rep.length ? '<div class="grid g2">' + rep.map(r => '<div class="card"><div class="row between"><b>' + esc(nom(r.aid)) + '</b><b class="monto">' + U.money(r.monto) + '</b></div><p class="muted mt-s">' + esc([r.metodo, U.fdate(r.fecha), r.referencia && 'ref. ' + r.referencia, r.montoBs && bs(r.montoBs)].filter(Boolean).join(', ')) + (r.nota ? '<br>' + esc(r.nota) : '') + '<br>Reportó ' + esc(r.por || 'la familia') + ' el ' + U.fdatetime(r.creado) + '</p>' + (r.comprobante ? '<img class="compr" src="' + r.comprobante + '" alt="Comprobante">' : '') + (ed ? '<div class="row mt"><button class="btn btn-primary btn-sm" data-ok="' + r.aid + '/' + r.id + '">Confirmar pago</button><button class="btn btn-danger btn-sm" data-no="' + r.aid + '/' + r.id + '">No llegó</button></div>' : '') + '</div>').join('') + '</div>' : '<div class="card">' + App.empty('No hay pagos por confirmar. Aquí llegan los que reportan las familias desde su cuenta.') + '</div>';
          $$('[data-ok]', box).forEach(b => b.onclick = () => { const [aid, k] = b.dataset.ok.split('/'), r = S.data.reportesPago[aid][k]; App.abonoForm(aid, { monto: r.monto, metodo: r.metodo, fecha: r.fecha, referencia: r.referencia, montoBs: r.montoBs }, ab => C.db.update('reportesPago/' + aid + '/' + k, { estado: 'confirmado', recibo: ab.recibo })); });
          $$('[data-no]', box).forEach(b => b.onclick = async () => { if (await UI.confirm('¿Marcar que este pago no llegó? La familia lo verá en su cuenta.', { danger: true, ok: 'No llegó' })) await C.db.update('reportesPago/' + b.dataset.no, { estado: 'rechazado' }); });
        } else {
          const all = App.list('movimientos'), m = all.filter(x => (x.fecha || '').slice(0, 7) === ui.mes).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado), s = (l, t) => l.filter(x => x.tipo === t).reduce((q, x) => q + (+x.monto || 0), 0), med = CAT.PAGO.map(k => [k, m.filter(x => x.tipo === 'ingreso' && x.metodo === k).reduce((q, x) => q + +x.monto, 0)]).filter(x => x[1]);
          box.innerHTML = '<div class="grid g3">' + App.kpi('Ingresos del mes', U.money(s(m, 'ingreso')), med.map(x => x[0] + ' ' + U.money(x[1])).join(', ') || 'Sin ingresos', 'wallet', '#0f7031') + App.kpi('Egresos del mes', U.money(s(m, 'egreso')), 'Gastos registrados', 'down', '#b42318') + App.kpi('Saldo en caja', U.money(s(all, 'ingreso') - s(all, 'egreso')), 'De toda la historia', 'chart', '#1f4631') + '</div><div class="row-wrap mt mb"><input type="month" id="mm" aria-label="Mes" value="' + ui.mes + '" style="width:auto"><span class="grow"></span>' + (ed ? '<button class="btn btn-ghost btn-sm" data-mv="ingreso">Otro ingreso</button><button class="btn btn-ghost btn-sm" data-mv="egreso">Registrar gasto</button>' : '') + '<button class="btn btn-ghost btn-sm" id="mx">Exportar a Excel</button></div><div class="card lista">' +
            (m.map(x => '<div class="fila"><span class="grow"><b>' + esc(x.concepto) + '</b><small>' + U.fdate(x.fecha) + ', ' + esc(x.metodo || '') + '. ' + esc(x.detalle || '') + '</small></span><b class="monto ' + (x.tipo === 'ingreso' ? 'bien' : 'mal') + '">' + (x.tipo === 'ingreso' ? '+' : '−') + ' ' + U.money(x.monto) + '</b>' + (ed && !x.atletaId && !x.nomina ? '<button class="icon-btn" data-bm="' + x.id + '" aria-label="Eliminar movimiento">✕</button>' : '') + '</div>').join('') || App.empty('No hay movimientos en este mes.')) + '</div>';
          $('#mm', box).onchange = e => { ui.mes = e.target.value || U.ym(); draw(); }; $$('[data-mv]', box).forEach(b => b.onclick = () => b.dataset.mv === 'egreso' ? App.gastoForm() : movForm(b.dataset.mv));
          $('#mx', box).onclick = () => U.downloadText('Caja_' + ui.mes + '.csv', U.toCSV(m, [{ label: 'Fecha', key: 'fecha' }, { label: 'Tipo', key: 'tipo' }, { label: 'Concepto', key: 'concepto' }, { label: 'Detalle', key: 'detalle' }, { label: 'Medio', key: 'metodo' }, { label: 'Referencia', key: 'referencia' }, { label: 'USD', get: x => String(x.monto).replace('.', ',') }, { label: 'Registró', key: 'por' }]));
          $$('[data-bm]', box).forEach(b => b.onclick = async () => { const x = S.data.movimientos[b.dataset.bm]; if (await UI.confirm('¿Eliminar "' + x.concepto + '" por ' + U.money(x.monto) + '?', { danger: true, ok: 'Eliminar' })) { await C.db.update('', { ['finanzas/movimientos/' + b.dataset.bm]: null, ['finanzas/soportes/' + b.dataset.bm]: null }); App.audit('Eliminó movimiento', x.concepto + ' ' + U.money(x.monto)); } });
        }
      };
      draw(); return draw;
    }
  };
  function debeDesde(e) { const p = e.pendientes, v = p.map(c => c.vence || c.fecha).filter(Boolean).sort()[0]; return p.length === 1 ? esc(p[0].concepto) : p.length + ' pagos pendientes' + (v && v < U.today() ? ' desde el ' + U.fdate(v, 'dm') : ''); }
  function movForm(tipo) {
    UI.modal({ title: tipo === 'ingreso' ? 'Otro ingreso' : 'Registrar gasto', body: UI.formHTML([{ k: 'concepto', l: 'Concepto', t: 'select', opts: tipo === 'ingreso' ? CAT.CONCEPTOS_INGRESO : CAT.CONCEPTOS_EGRESO, req: true }, { k: 'monto', l: 'Monto (USD)', t: 'number', step: '0.01', min: 0, req: true }, { k: 'fecha', l: 'Fecha', t: 'date', def: U.today(), req: true }, { k: 'metodo', l: 'Medio de pago', t: 'select', opts: CAT.PAGO }, { k: 'referencia', l: 'Referencia' }, { k: 'detalle', l: 'Detalle', full: true }]),
      actions: [{ label: 'Cancelar' }, { label: 'Guardar', cls: 'btn-primary', onClick: async ov => { if (!UI.validate(ov)) return false; const d = UI.readForm(ov); await C.db.push('finanzas/movimientos', Object.assign(d, { tipo, monto: U.r2(d.monto), creado: Date.now(), por: S.me.nombre })); App.audit('Registró ' + tipo, d.concepto + ' ' + U.money(d.monto)); UI.toast('Guardado'); } }] });
  }
})();
