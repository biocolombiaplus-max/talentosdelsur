/* ==========================================================================
   Portal de la familia: inicio, estado de cuenta y reporte de pagos
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CAT, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc;
  const hijos = () => App.atletas();
  const yo = () => App.atleta(S.atletaId) || hijos()[0];
  const selector = a => hijos().length > 1 ? '<div class="tabs hijos">' + hijos().map(h => '<button data-h="' + h.id + '" class="' + (h.id === a.id ? 'on' : '') + '">' + esc(h.nombres.split(' ')[0]) + '</button>').join('') + '</div>' : '';
  const enlazar = (el, draw) => $$('[data-h]', el).forEach(b => b.onclick = () => { S.atletaId = b.dataset.h; draw(); });
  const vacio = '<div class="card">' + App.empty('Tu usuario aún no tiene atletas vinculados. Escríbele a la administración del club.') + '</div>';
  const saldo = (e, btn) => '<div class="card cta ' + (e.mora > 0 ? 'mal' : e.debe > 0 ? 'med' : 'bien') + '"><div><small>' + (e.debe > 0 ? (e.mora > 0 ? 'Tienes pagos vencidos' : 'Próximo a pagar') : 'Estado de cuenta') + '</small><b>' + (e.debe > 0 ? U.money(e.debe) : 'Estás al día') + '</b>' + (e.favor > 0 ? '<span>Saldo a favor: ' + U.money(e.favor) + '</span>' : '') + '</div>' + btn + '</div>';

  function reportar(a) {
    const e = App.cuenta(a.id); let comp = '';
    UI.modal({ title: 'Reportar un pago', body: (App.cfg().cuentaPago ? '<div class="aviso card mb"><b>Datos para pagar</b><p>' + esc(App.cfg().cuentaPago) + '</p></div>' : '') + UI.formHTML([{ k: 'metodo', l: 'Medio de pago', t: 'select', opts: CAT.PAGO, req: true }, { k: 'fecha', l: 'Fecha', t: 'date', def: U.today(), max: U.today(), req: true }, { k: 'monto', l: 'Monto en USD', t: 'number', min: 0, step: '0.01', def: e.debe || '', req: true }, { k: 'montoBs', l: 'Monto en Bs., si aplica', t: 'number', min: 0, step: '0.01' }, { k: 'referencia', l: 'Referencia' }, { k: 'nota', l: 'Qué estás pagando' }]) + '<label class="btn btn-ghost mt"><input type="file" accept="image/*" id="rcp" hidden><span id="rcn">Adjuntar comprobante</span></label>',
      onOpen(ov) { $('#rcp', ov).onchange = async ev => { try { comp = await U.compressImage(ev.target.files[0], 1000, 'image/jpeg', 0.7); $('#rcn', ov).textContent = 'Comprobante adjunto'; } catch (x) { UI.toast('No se pudo leer la imagen', 'err'); } }; },
      actions: [{ label: 'Cancelar' }, { label: 'Enviar reporte', cls: 'btn-primary', onClick: async ov => { if (!UI.validate(ov)) return false; const d = UI.readForm(ov); d.monto = U.r2(d.monto); if (!(d.monto > 0)) { UI.toast('Escribe el monto', 'warn'); return false; } ['montoBs', 'referencia', 'nota'].forEach(k => { if (!d[k]) delete d[k]; }); if (comp) d.comprobante = comp; await C.db.push('reportesPago/' + a.id, Object.assign(d, { estado: 'pendiente', creado: Date.now(), por: S.me.nombre })); UI.toast('Pago reportado. El club lo confirmará.'); } }] });
  }

  App.views.inicio = {
    title: 'Inicio', mod: 'inicio', sub: () => U.fdate(U.today(), 'long'),
    render(el) {
      const draw = () => {
        const a = yo(); if (!a) { el.innerHTML = vacio; return; } const e = App.cuenta(a.id), ev = App.nextEvents(a.categoria, App.ui.masEventos ? 12 : 3, a.id), pila = esc(a.nombres.split(' ')[0]);
        const pregunta = x => { const c = (x.confirmados || {})[a.id]; return '<div class="row conf"><span class="muted grow">' + (c === 'si' ? pila + ' va a asistir' : c === 'no' ? 'Avisaste que no va' : '¿' + pila + ' va a asistir?') + '</span><button class="btn btn-sm ' + (c === 'si' ? 'btn-primary' : 'btn-ghost') + '" data-c="si" data-i="' + x.id + '">Sí</button><button class="btn btn-sm ' + (c === 'no' ? 'btn-dark' : 'btn-ghost') + '" data-c="no" data-i="' + x.id + '">No</button></div>'; };
        const agenda = '<div class="card mt"><div class="card-hd"><h3>Lo que viene</h3>' + (ev.length > 2 ? '<button class="lnk" data-mas>' + (App.ui.masEventos ? 'Ver menos' : 'Ver todo') + '</button>' : '') + '</div>' + (ev.map(x => '<div class="ev-g">' + App.evRow(x) + (x._t === 'entreno' ? pregunta(x) : (x.convocados || {})[a.id] ? '<div class="conf"><span class="badge b-green">' + pila + ' está convocado</span></div>' : '') + '</div>').join('') || App.empty('No hay actividades programadas.')) + '</div>';
        const plata = '<div class="mt">' + saldo(e, '<a class="btn ' + (e.mora > 0 ? 'btn-primary' : 'btn-ghost') + '" href="#/cuenta">' + (e.debe > 0 ? 'Ver y pagar' : 'Ver mi cuenta') + '</a>') + '</div>';
        el.innerHTML = selector(a) + '<div class="hola">' + App.avatar(a, 'lg') + '<div><h3>' + esc(U.fullName(a)) + '</h3><span>' + esc(App.catName(a.categoria)) + (a.dorsal ? '. Camiseta ' + esc(a.dorsal) : '') + '</span></div></div>' + App.cartaTarjeta(a) + (e.mora > 0 ? plata : '') + agenda + App.informeTarjeta(a) + App.patBanner() + App.nutriTarjeta(a) + App.grupoTarjeta(a) + (e.mora > 0 ? '' : plata);
        if ($('[data-mas]', el)) $('[data-mas]', el).onclick = () => { App.ui.masEventos = !App.ui.masEventos; draw(); };
        enlazar(el, draw); App.patBind(el); $$('[data-c]', el).forEach(b => b.onclick = () => C.db.set('entrenamientos/' + b.dataset.i + '/confirmados/' + a.id, b.dataset.c).then(() => UI.toast('Respuesta guardada')));
      };
      draw(); return draw;
    }
  };
  App.views.cuenta = {
    title: 'Estado de cuenta', mod: 'cuenta', sub: 'Deudas, pagos y recibos',
    render(el) {
      const draw = () => {
        const a = yo(); if (!a) { el.innerHTML = vacio; return; } const e = App.cuenta(a.id), rp = U.list((S.data.reportesPago || {})[a.id]).filter(r => r.estado !== 'confirmado').sort((x, y) => y.creado - x.creado);
        el.innerHTML = selector(a) + saldo(e, '<button class="btn btn-primary" id="rp">Reportar un pago</button>') + (rp.length ? '<div class="card mt"><div class="card-hd"><h3>Pagos reportados</h3></div>' + rp.map(r => '<div class="fila"><span class="grow"><b>' + U.money(r.monto) + '</b><small>' + esc(r.metodo) + ', ' + U.fdate(r.fecha) + '</small></span><span class="badge ' + (r.estado === 'rechazado' ? 'b-red' : 'b-gold') + '">' + (r.estado === 'rechazado' ? 'El club no lo encontró' : 'En revisión') + '</span></div>').join('') + '</div>' : '') +
          '<div class="grid g2 mt"><div class="card"><div class="card-hd"><h3>Detalle</h3>' + App.perfilBadge(e.perfil) + '</div>' + App.tablaCargos(e) + '</div><div class="card"><div class="card-hd"><h3>Recibos</h3></div>' + (e.abonos.slice().reverse().map(x => '<div class="fila"><span class="grow"><b>' + U.money(x.monto) + '</b><small>' + U.fdate(x.fecha) + ', ' + esc(x.metodo) + '. ' + esc(x.detalle || '') + '</small></span><button class="btn btn-ghost btn-sm" data-r="' + x.id + '">' + esc(x.recibo) + '</button></div>').join('') || App.empty('Aún no hay pagos.')) + '</div></div>';
        enlazar(el, draw); $('#rp', el).onclick = () => reportar(a); $$('[data-r]', el).forEach(b => b.onclick = () => App.recibo(a.id, e.abonos.find(x => x.id === b.dataset.r)));
      };
      draw(); return draw;
    }
  };
})();
