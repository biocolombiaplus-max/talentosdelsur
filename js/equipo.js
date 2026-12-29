/* Ficha que llena cada persona del club. Llega a Nómina, donde se aprueba y se le pone el pago. */
(async function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C, $ = U.$, el = $('#eq');
  const CARGOS = ['Director general', 'Coordinador deportivo', 'Coordinador de planificación', 'Entrenador', 'Entrenador de porteros', 'Preparador físico', 'Personal de administración', 'Personal de mantenimiento', 'Redes sociales (RRSS)', 'Fisioterapeuta', 'Nutricionista', 'Transporte', 'Otro'];
  const caja = (t, p, f) => '<div class="box"><h3>' + t + '</h3><p>' + p + '</p>' + UI.formHTML(f) + '</div>';
  el.innerHTML = '<h2 style="font-size:36px;line-height:1.05">Tu ficha de personal</h2><p class="lead" style="margin:6px 0 18px">Son 2 minutos. La administración la revisa y te agrega a la nómina.</p>' + (C.HAS_FB ? '' : '<div class="demo-banner"><b>Versión de prueba.</b> La ficha queda guardada solo en este navegador.</div>') + '<form id="ef" novalidate>' +
    caja('Tus datos', 'Como aparecen en tu cédula.', [{ k: 'nombre', l: 'Nombre y apellido', req: true, full: true }, { k: 'cedula', l: 'Cédula', req: true, im: 'numeric', ph: 'Sin puntos' }, { k: 'nacimiento', l: 'Fecha de nacimiento', t: 'date', max: U.today(), req: true }, { k: 'telefono', l: 'WhatsApp', t: 'tel', req: true }, { k: 'email', l: 'Correo', t: 'email', im: 'email' }]) +
    caja('Tu trabajo en el club', 'Si aún no empiezas, pon la fecha acordada.', [{ k: 'cargo', l: 'Cargo', t: 'select', opts: CARGOS, req: true }, { k: 'ingreso', l: 'Fecha en que empezaste', t: 'date', req: true }]) +
    caja('Dónde recibes tu pago', 'Escribe los datos con cuidado: ahí te llega.', [{ k: 'metodo', l: 'Medio de pago', t: 'select', opts: ['Pago móvil', 'Transferencia', 'Zelle', 'Efectivo'], req: true }, { k: 'banco', l: 'Banco' }, { k: 'cuenta', l: 'Teléfono, cuenta o correo', full: true, help: 'Pago móvil: el teléfono. Transferencia: los 20 dígitos. Zelle: el correo.' }]) +
    '<label class="check box" style="display:flex"><input type="checkbox" name="acepta" required><span>Autorizo a ' + U.esc(CFG.CLUB.nombre) + ' a usar estos datos para mi pago, mis recibos y las obligaciones laborales. Solo los ve la administración.</span></label><button class="btn btn-primary btn-lg" style="width:100%">Enviar mi ficha</button></form>';
  await C.init();
  $('#ef').onsubmit = async e => {
    e.preventDefault(); const f = e.target; if (!UI.validate(f)) return; const d = UI.readForm(f), b = $('button.btn-primary', f); if (U.onlyDigits(d.cedula).length < 6) return UI.toast('Revisa tu número de cédula', 'warn'); if (d.metodo !== 'Efectivo' && !d.cuenta) return UI.toast('Escribe los datos donde recibes el pago', 'warn');
    b.disabled = true; b.textContent = 'Enviando…'; Object.keys(d).forEach(k => { if (d[k] === '') delete d[k]; });
    try { await C.db.create('nomina/solicitudes/' + U.uid('s'), Object.assign(d, { estado: 'pendiente', creado: Date.now() })); } catch (x) { b.disabled = false; b.textContent = 'Enviar mi ficha'; return UI.toast('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo', 'err', 5000); }
    el.innerHTML = '<div class="box" style="text-align:center;padding:44px 22px"><img src="assets/escudo-256.png" alt="" style="width:84px;margin:0 auto 14px;display:block"><h2 style="font-size:32px">Listo, ' + U.esc(d.nombre.split(' ')[0]) + '</h2><p>La administración ya tiene tu ficha. Te avisan cuando quede aprobada.</p></div>'; window.scrollTo(0, 0);
  };
})();
