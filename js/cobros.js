/* ==========================================================================
   Cobranza → Cobros automáticos: encender, reglas, vista previa del correo,
   envío inmediato y WhatsApp uno por uno mientras no esté el canal oficial.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C, App = window.App, S = App.S, P = window.COBROS;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  let con = null, pidio = 0;
  const reglas = () => Object.assign({}, P.REGLAS, App.priv().cobros), club = () => P.club(CFG, S.data.config), envios = () => (S.data.cobros || {}).envios || {};
  const familias = () => P.plan({ atletas: S.data.atletas, cuentas: S.data.cuentas, reportes: S.data.reportesPago, envios: envios(), reglas: reglas(), hoy: U.today() });
  const waHoy = f => (envios()[f.clave] || {}).wa === U.today();
  async function conexiones(draw) {
    if (Date.now() - pidio < 60000) return; pidio = Date.now(); let r = {};
    try { const x = await fetch('/api/cobros', { cache: 'no-store' }); if (x.ok) r = await x.json(); } catch (e) { }
    con = { base: C.HAS_FB && !!r.base, correo: !!r.correo, whatsapp: !!r.whatsapp, horario: !!r.horario }; draw();
  }
  const listo = () => con && con.base && (con.correo || con.whatsapp);
  async function llamar(cuerpo) {
    const u = C.HAS_FB && C.auth.auth.currentUser, r = await fetch('/api/cobros', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (u ? await u.getIdToken() : '') }, body: JSON.stringify(cuerpo) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo enviar'); return j;
  }
  const falta = () => UI.modal({ title: 'Falta conectar el envío', size: 'sm', body: '<p style="line-height:1.6">Para que los correos salgan solos hay que conectar la base de datos y el correo del club. Mientras tanto puedes ver cómo quedan y enviar los cobros por WhatsApp uno por uno.</p>', actions: [{ label: 'Entendido', cls: 'btn-primary' }] });

  function verCorreo(f) {
    const m = P.correo(f, club());
    UI.modal({ title: 'Así llega el correo', size: 'lg', body: '<dl class="co-cab"><div><dt>Para</dt><dd>' + esc(f.correos.join(', ') || 'Sin correo registrado') + '</dd></div><div><dt>Asunto</dt><dd>' + esc(m.asunto) + '</dd></div></dl><iframe class="co-prev" sandbox="allow-popups allow-popups-to-escape-sandbox" title="Vista previa del correo"></iframe>',
      onOpen(ov) { $('iframe', ov).srcdoc = m.html; }, actions: [{ label: 'Cerrar' }].concat(f.correos.length && f.estado !== 'pausa' ? [{ label: 'Enviar este correo', cls: 'btn-primary', onClick: () => { enviar([f]); } }] : []) });
  }
  async function enviar(l) {
    if (!listo()) return setTimeout(falta, 250);
    if (!await UI.confirm(l.length === 1 ? 'Se enviará el cobro a la familia de ' + l[0].hijos.map(h => h.nombre).join(' y ') + '.' : 'Se enviarán los cobros de ' + l.length + ' familias.', { title: 'Enviar cobros', ok: 'Enviar ahora' })) return;
    UI.toast('Enviando…');
    try { const r = await llamar({ accion: 'enviar', claves: l.map(f => f.clave) }); App.audit('Envió cobros', r.correos + ' correos, ' + r.whatsapp + ' WhatsApp'); UI.toast(r.correos + ' correos enviados' + (r.whatsapp ? ' y ' + r.whatsapp + ' WhatsApp' : '') + (r.fallos ? '. ' + r.fallos + ' fallaron' : '') + (r.faltan ? '. Quedan ' + r.faltan + ', vuelve a enviar' : ''), r.fallos ? 'warn' : 'ok', 6000); }
    catch (e) { UI.toast(e.message, 'err', 6000); }
  }
  /* WhatsApp asistido: el mensaje sale escrito y al volver sigue la próxima familia */
  function porWhatsApp(l) {
    let i = 0;
    UI.modal({ title: 'Enviar por WhatsApp', size: 'sm', body: '<div id="coW"></div>', actions: [{ label: 'Terminar' }], onOpen(ov, cerrar) {
      const pinta = () => {
        const f = l[i], b = $('#coW', ov); if (!f) { b.innerHTML = '<p class="co-fin">Listo. Ya les escribiste a todas las familias de esta lista.</p>'; return; }
        b.innerHTML = '<p class="muted">Familia ' + (i + 1) + ' de ' + l.length + '</p><h3 class="tit">' + esc(f.nombre) + '</h3><p>' + esc(f.hijos.map(h => h.nombre).join(' y ')) + '. <b>' + U.money(f.total) + '</b></p><pre class="co-msg">' + esc(P.mensaje(f, club()).replace(/\*/g, '')) + '</pre><button class="btn btn-wa btn-lg btn-block" id="coA">' + ico('wa', 'width:19px') + ' Abrir WhatsApp</button><button class="lnk" id="coS">Saltar esta familia</button>';
        $('#coA', b).onclick = async () => { U.wa(f.tel, P.mensaje(f, club())); await C.db.set('cobros/envios/' + f.clave + '/wa', U.today()); i++; pinta(); }; $('#coS', b).onclick = () => { i++; pinta(); };
      }; pinta();
    } });
  }
  async function pausar(f) { const p = f.estado !== 'pausa' || null; await C.db.update('', Object.fromEntries(f.hijos.map(h => ['cuentas/' + h.id + '/sinAviso', p]))); App.audit(p ? 'Pausó los cobros' : 'Reactivó los cobros', f.nombre); UI.toast(p ? 'No se le enviarán cobros a esta familia' : 'Esta familia volverá a recibir los cobros'); }

  const EST = { enviar: ['Para enviar', 'b-gold'], espera: ['Ya avisada', 'b-green'], revision: ['Pago por confirmar', ''], tope: ['Mejor llamar', 'b-red'], pausa: ['En pausa', ''] };
  App.pintarCobros = (box, draw) => {
    const R = reglas(), l = familias(), hoy = l.filter(f => f.estado === 'enviar'), conCorreo = hoy.filter(f => f.correos.length), wa = l.filter(f => ['enviar', 'espera', 'tope'].includes(f.estado) && f.tel && !waHoy(f)), hist = U.list((S.data.cobros || {}).historial).sort((a, b) => b.ts - a.ts).slice(0, 8);
    const luz = (ok, t, si, no) => '<li class="' + (ok ? 'si' : '') + '"><b>' + t + '</b><span>' + (con ? (ok ? si : no) : 'Revisando…') + '</span></li>';
    box.innerHTML = '<div class="card co-top"><div class="grow"><h3>' + (R.activo ? (listo() && con.horario ? 'Los cobros salen solos cada mañana' : 'Encendido, falta conectar el envío') : 'Envío automático apagado') + '</h3><p class="muted">Cada familia recibe un solo mensaje con lo de todos sus hijos.</p></div><button class="btn ' + (R.activo ? 'btn-ghost' : 'btn-primary') + '" id="coE">' + (R.activo ? 'Apagar' : 'Encender') + '</button><ul class="co-luz">' + luz(con && con.base, 'Base de datos', 'Conectada', 'Falta conectar') + luz(con && con.correo, 'Correo del club', 'Conectado', 'Falta conectar') + luz(con && con.whatsapp, 'WhatsApp automático', 'Conectado', 'Uno por uno por ahora') + '</ul></div>' +
      '<div class="card mt"><div class="card-hd"><h3>Familias con pagos</h3></div><div class="row-wrap mb"><button class="btn btn-primary" id="coT"' + (conCorreo.length ? '' : ' disabled') + '>Enviar ' + conCorreo.length + (conCorreo.length === 1 ? ' correo' : ' correos') + ' ahora</button><button class="btn btn-wa" id="coU"' + (wa.length ? '' : ' disabled') + '>' + ico('wa', 'width:17px') + ' WhatsApp uno por uno (' + wa.length + ')</button></div>' +
      (l.length ? l.map((f, i) => { const v = envios()[f.clave] || {}, e = EST[f.estado]; return '<div class="fila co-f"><span class="grow"><b>' + esc(f.nombre) + '</b><small>' + esc(f.hijos.map(h => h.nombre).join(' y ')) + '. ' + P.estadoTxt(f) + '</small><small class="' + (f.correos.length ? '' : 'mal') + '">' + esc(f.correos.join(', ') || 'Sin correo registrado') + '</small>' + (v.fallo ? '<small class="mal">' + esc(Object.values(v.canal || {}).join('. ')) + '</small>' : f.ultimo ? '<small>Último aviso: ' + U.fdate(f.ultimo) + '</small>' : '') + '</span><span class="co-d"><b class="monto ' + (f.mora ? 'mal' : 'med') + '">' + U.money(f.total) + '</b><span class="badge ' + e[1] + '">' + e[0] + '</span>' + (waHoy(f) ? '<span class="badge b-green">WhatsApp hoy</span>' : '') + '</span><span class="row acc"><button class="btn btn-ghost btn-sm" data-v="' + i + '">Ver correo</button><button class="btn btn-ghost btn-sm" data-p="' + i + '">' + (f.estado === 'pausa' ? 'Reactivar' : 'Pausar') + '</button></span></div>'; }).join('') : App.empty('Nadie tiene pagos vencidos ni por vencer en estos días.')) + '</div>' +
      '<form class="card mt" id="coR"><div class="card-hd"><h3>Cuándo se envía</h3></div>' + UI.formHTML([{ k: 'diasAntes', l: 'Días antes de vencer', t: 'number', min: 0, max: 15, req: true }, { k: 'cada', l: 'Si no paga, repetir cada (días)', t: 'number', min: 2, max: 30, req: true }, { k: 'maximo', l: 'Máximo de avisos por deuda vencida', t: 'number', min: 1, max: 12, req: true, help: 'Después aparece “Mejor llamar”.' }, { k: 'generar', l: 'x', t: 'check', text: 'Crear las mensualidades al empezar cada mes', full: true }, { k: 'ambos', l: 'x', t: 'check', text: 'Escribir también al padre y a la madre, no solo al representante', full: true }], R) + '<div class="row-wrap mt"><button class="btn btn-primary" type="submit">Guardar</button>' + (C.HAS_FB ? '<button class="btn btn-ghost" type="button" id="coP">Enviarme un correo de prueba</button>' : '') + '</div></form>' +
      (hist.length ? '<div class="card mt"><div class="card-hd"><h3>Envíos recientes</h3></div>' + hist.map(h => '<div class="fila"><span class="grow"><b>' + h.correos + ' correos' + (h.whatsapp ? ', ' + h.whatsapp + ' WhatsApp' : '') + '</b><small>' + U.fdatetime(h.ts) + ', ' + esc(h.por) + (h.mensualidades ? '. Creó ' + h.mensualidades + ' mensualidades' : '') + '</small></span>' + (h.fallos ? '<span class="badge b-red">' + h.fallos + ' con error</span>' : '<span class="badge b-green">Sin errores</span>') + '</div>').join('') + '</div>' : '');
    $('#coE', box).onclick = async () => { if (!R.activo && !await UI.confirm('Cada mañana, entre las 9 y las 10, se les escribirá a las familias con pagos por vencer o vencidos.' + (R.generar ? ' También se crearán las mensualidades al empezar cada mes.' : ''), { title: 'Encender cobros automáticos', ok: 'Encender' })) return; await C.db.update('config/privado/cobros', { activo: !R.activo }); App.audit(R.activo ? 'Apagó los cobros automáticos' : 'Encendió los cobros automáticos', ''); };
    $('#coT', box).onclick = () => enviar(conCorreo); $('#coU', box).onclick = () => porWhatsApp(wa);
    $$('[data-v]', box).forEach(b => b.onclick = () => verCorreo(l[b.dataset.v])); $$('[data-p]', box).forEach(b => b.onclick = () => pausar(l[b.dataset.p]));
    $('#coR', box).onsubmit = async e => { e.preventDefault(); if (!UI.validate(e.target)) return; await C.db.update('config/privado/cobros', UI.readForm(e.target)); App.audit('Cambió las reglas de cobro', ''); UI.toast('Reglas guardadas'); };
    if ($('#coP', box)) $('#coP', box).onclick = async () => { if (!con || !con.correo || !con.base) return falta(); try { const r = await llamar({ accion: 'prueba' }); UI.toast('Correo enviado a ' + r.para); } catch (e) { UI.toast(e.message, 'err', 6000); } };
    conexiones(draw);
  };
})();
