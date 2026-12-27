/* ==========================================================================
   Cobros automáticos: a quién se le escribe, cuándo y qué dice el mensaje.
   Lo usan el panel (vista previa) y el servidor (envío), así siempre coinciden.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const enNodo = typeof module !== 'undefined' && module.exports;
  const K = enNodo ? require('./calculo.js') : raiz.CALCULO;
  const REGLAS = { activo: false, generar: true, diasAntes: 3, cada: 7, maximo: 4, ambos: false };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dias = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const fecha = f => +f.slice(8, 10) + ' de ' + K.MESES[+f.slice(5, 7) - 1].toLowerCase();
  const plata = n => '$\u00a0' + (+n || 0).toLocaleString('es-VE', { minimumFractionDigits: Math.abs(n % 1) > 0.004 ? 2 : 0, maximumFractionDigits: 2 });
  const correoOk = c => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]{2,}$/.test(c || '');
  const unir = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
  const tel = t => { let d = String(t || '').replace(/\D/g, ''); if (/^0?4\d{9}$/.test(d)) d = '58' + d.replace(/^0/, ''); return d.length >= 10 ? d : ''; };
  const pila = n => String(n || '').trim().split(/\s+/)[0] || '';

  /* Una familia por representante: los hermanos van juntos en un solo mensaje.
     estado: 'enviar' | 'espera' | 'revision' | 'tope' | 'pausa' */
  function plan({ atletas, cuentas, reportes, envios, reglas, hoy }) {
    const R = Object.assign({}, REGLAS, reglas), fam = {};
    K.lista(atletas).filter(a => a.estado === 'activo').forEach(a => {
      const cta = (cuentas || {})[a.id], e = K.estadoCuenta(cta, hoy), cargos = e.pendientes.filter(c => dias(hoy, c.vence || c.fecha || hoy) <= +R.diasAntes);
      if (!cargos.length) return;
      const clave = String(a.repCedula || a.repEmail || tel(a.repTelefono) || a.id).toLowerCase().replace(/[^a-z0-9]/g, '_');
      const f = fam[clave] = fam[clave] || { clave, nombre: a.repNombre || [a.nombres, a.apellidos].join(' '), propio: !a.repNombre, correos: [], tel: '', hijos: [], pausa: false, revision: false };
      f.hijos.push({ id: a.id, nombre: pila(a.nombres), completo: [a.nombres, a.apellidos].filter(Boolean).join(' '), cargos: cargos.map(c => ({ id: a.id + '/' + c.id, concepto: c.concepto, debe: c.debe, vence: c.vence || c.fecha || hoy, mora: c.estado === 'mora' })) });
      const cs = R.ambos ? [a.repEmail, a.padreEmail, a.madreEmail] : [a.repEmail || a.madreEmail || a.padreEmail];
      cs.map(c => String(c || '').trim().toLowerCase()).filter(correoOk).forEach(c => { if (!f.correos.includes(c)) f.correos.push(c); });
      f.tel = f.tel || tel(a.repTelefono); f.pausa = f.pausa || !!(cta && cta.sinAviso);
      f.revision = f.revision || K.lista((reportes || {})[a.id]).some(r => r.estado === 'pendiente');
    });
    return Object.values(fam).map(f => {
      const cs = f.hijos.flatMap(h => h.cargos), ant = (envios || {})[f.clave] || {}, previos = ant.cargos || [], sigue = cs.some(c => previos.includes(c.id));
      f.total = K.r2(cs.reduce((t, c) => t + c.debe, 0)); f.mora = cs.some(c => c.mora); f.etapa = f.mora ? 'mora' : 'previo'; f.cargos = cs.map(c => c.id);
      f.vence = cs.map(c => c.vence).sort()[0]; f.hoy = hoy; f.ultimo = ant.fecha || ''; f.moras = (sigue ? +ant.moras || 0 : 0) + (f.mora ? 1 : 0);
      const pas = ant.fecha ? dias(ant.fecha, hoy) : 999, nuevo = cs.some(c => !previos.includes(c.id));
      f.estado = f.pausa ? 'pausa' : f.revision ? 'revision' : ant.fallo ? 'enviar' : f.mora && f.moras > +R.maximo ? 'tope'
        : !sigue ? 'enviar' : pas < 2 ? 'espera' : (f.mora && ant.etapa !== 'mora') || nuevo || (f.mora && pas >= +R.cada) ? 'enviar' : 'espera';
      return f;
    }).sort((a, b) => a.vence.localeCompare(b.vence));
  }

  const detalle = f => f.hijos.map(h => h.nombre + ': ' + h.cargos.map(c => c.concepto).join(', ')).join('; ');
  const enlacePago = (f, club) => 'https://wa.me/' + tel(club.whatsapp) + '?text=' + encodeURIComponent('Hola. Soy ' + f.nombre + ' y quiero pagar ' + plata(f.total) + ' de ' + detalle(f) + '. ¿Cómo hago el pago?');
  const estadoTxt = f => { const n = dias(f.hoy, f.vence); return f.mora ? 'Venció el ' + fecha(f.vence) : n === 0 ? 'Vence hoy' : n === 1 ? 'Vence mañana' : 'Vence el ' + fecha(f.vence); };

  function mensaje(f, club) {
    return 'Hola, ' + pila(f.nombre) + '. Le escribimos de *' + club.corto + '*.\n\n' + (f.mora ? 'Tiene un saldo pendiente' : 'Le recordamos su próximo pago') + ':\n' + f.hijos.map(h => h.cargos.map(c => '• ' + h.nombre + ', ' + c.concepto + ': ' + plata(c.debe)).join('\n')).join('\n') + '\n\n*Total: ' + plata(f.total) + '*. ' + estadoTxt(f) + '.' + (club.cuentaPago ? '\n\n' + club.cuentaPago : '') + '\n\nResponda este mensaje para pagar. Si ya pagó, envíenos la referencia. Gracias.';
  }

  function correo(f, club) {
    const quien = f.propio ? 'tu cuenta' : 'la cuenta de ' + unir(f.hijos.map(h => h.nombre)), wa = enlacePago(f, club), app = club.url + 'app.html';
    const asunto = f.mora ? 'Saldo pendiente de ' + unir(f.hijos.map(h => h.nombre)) + ': ' + plata(f.total) : 'Pago de ' + unir(f.hijos.map(h => h.nombre)) + ': ' + plata(f.total) + '. ' + estadoTxt(f);
    const intro = f.mora ? 'Te escribimos porque ' + quien + ' tiene un saldo pendiente. Si necesitas acordar otra fecha, escríbenos y lo revisamos.' : 'Este es el próximo pago de ' + quien + '. Te avisamos con tiempo para que lo hagas con calma.';
    const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;", col = f.mora ? '#b42318' : '#0f7031';
    const filas = f.hijos.map(h => '<tr><td colspan="2" style="' + F + 'padding:18px 0 4px;font-size:16px;font-weight:700;color:#17120d">' + esc(h.completo) + '</td></tr>' + h.cargos.map(c => '<tr><td style="' + F + 'padding:10px 12px 10px 0;border-bottom:1px solid #ebe5d9;font-size:15px;line-height:1.45;color:#3d342a">' + esc(c.concepto) + '<br><span style="font-size:13px;color:' + (c.mora ? '#b42318' : '#6c6254') + '">' + (c.mora ? 'Venció' : 'Vence') + ' el ' + fecha(c.vence) + '</span></td><td align="right" valign="top" style="' + F + 'padding:10px 0;border-bottom:1px solid #ebe5d9;font-size:15px;font-weight:700;color:#17120d;white-space:nowrap">' + plata(c.debe) + '</td></tr>').join('')).join('');
    const html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' + esc(asunto) + '</title></head><body style="margin:0;padding:0;background:#f3efe7">' +
      '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc(estadoTxt(f) + '. Total ' + plata(f.total) + '.') + '</div>' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f3efe7"><tr><td align="center" style="padding:24px 12px">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden" bgcolor="#ffffff">' +
      '<tr><td bgcolor="#17120d" style="padding:22px 28px;background:#17120d"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:16px"><img src="' + club.url + 'assets/escudo-256.png" width="46" alt="" style="display:block;width:46px;height:auto;border:0"></td><td style="' + F + 'font-size:18px;line-height:1.25;font-weight:700;color:#ffffff">' + esc(club.corto) + '</td></tr></table></td></tr>' +
      '<tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="33%" height="5" bgcolor="#fae61a" style="font-size:0;line-height:0">&nbsp;</td><td width="34%" height="5" bgcolor="#d90b1c" style="font-size:0;line-height:0">&nbsp;</td><td width="33%" height="5" bgcolor="#0f7031" style="font-size:0;line-height:0">&nbsp;</td></tr></table></td></tr>' +
      '<tr><td style="padding:30px 28px 8px"><p style="' + F + 'margin:0 0 8px;font-size:22px;line-height:1.25;font-weight:700;color:#17120d">Hola, ' + esc(pila(f.nombre)) + '</p><p style="' + F + 'margin:0;font-size:16px;line-height:1.55;color:#3d342a">' + esc(intro) + '</p></td></tr>' +
      '<tr><td style="padding:18px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f8f5ee" style="border-radius:14px"><tr><td style="padding:20px 22px"><p style="' + F + 'margin:0;font-size:15px;color:#6c6254">Total a pagar</p><p style="' + F + 'margin:2px 0 4px;font-size:40px;line-height:1.1;font-weight:800;color:#17120d">' + plata(f.total) + ' <span style="font-size:16px;font-weight:600">USD</span></p><p style="' + F + 'margin:0;font-size:15px;font-weight:700;color:' + col + '">' + estadoTxt(f) + '</p></td></tr></table></td></tr>' +
      '<tr><td style="padding:22px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#d90b1c" style="border-radius:12px"><a href="' + esc(wa) + '" target="_blank" style="' + F + 'display:block;padding:16px 20px;font-size:17px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px">Pagar por WhatsApp</a></td></tr></table><p style="' + F + 'margin:10px 0 0;text-align:center;font-size:14px;line-height:1.5;color:#6c6254">Se abre el chat del club con tu mensaje listo.</p></td></tr>' +
      '<tr><td style="padding:10px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' + filas + '</table></td></tr>' +
      (club.cuentaPago ? '<tr><td style="padding:22px 28px 0"><p style="' + F + 'margin:0 0 4px;font-size:15px;font-weight:700;color:#17120d">Datos para pagar</p><p style="' + F + 'margin:0;font-size:15px;line-height:1.6;color:#3d342a">' + esc(club.cuentaPago).replace(/\n/g, '<br>') + '</p></td></tr>' : '') +
      '<tr><td style="padding:22px 28px 30px"><p style="' + F + 'margin:0;font-size:15px;line-height:1.55;color:#3d342a">¿Ya pagaste? <a href="' + app + '" style="color:#a4111d;font-weight:700">Reporta tu pago en la app</a> o responde este correo con la referencia.</p></td></tr></table>' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px"><tr><td style="' + F + 'padding:20px 28px;font-size:13px;line-height:1.6;color:#6c6254;text-align:center">' + esc(club.nombre) + '<br>R.I.F. ' + esc(club.rif) + '. ' + esc(club.telefonos) + '<br><br>Recibes este correo porque registraste esta dirección en la ficha de inscripción. Si no quieres recibir más avisos de pago, responde con la palabra BAJA.</td></tr></table></td></tr></table></body></html>';
    const texto = 'Hola, ' + pila(f.nombre) + '\n\n' + intro + '\n\nTotal a pagar: ' + plata(f.total) + ' USD. ' + estadoTxt(f) + '.\n\n' + f.hijos.map(h => h.completo + '\n' + h.cargos.map(c => '- ' + c.concepto + ': ' + plata(c.debe) + ' (' + (c.mora ? 'venció' : 'vence') + ' el ' + fecha(c.vence) + ')').join('\n')).join('\n\n') + '\n\nPagar por WhatsApp:\n' + wa + (club.cuentaPago ? '\n\nDatos para pagar:\n' + club.cuentaPago : '') + '\n\n¿Ya pagaste? Repórtalo en ' + app + ' o responde este correo con la referencia.\n\n' + club.nombre + '\nR.I.F. ' + club.rif + '. ' + club.telefonos + '\nSi no quieres recibir más avisos de pago, responde con la palabra BAJA.';
    return { asunto, html, texto };
  }
  /* Datos del club para los mensajes: lo escrito en Configuración manda sobre config.js */
  const club = (CFG, pub) => { const c = Object.assign({}, CFG.CLUB, pub); return { nombre: CFG.CLUB.nombre, corto: CFG.CLUB.nombreCorto, rif: CFG.CLUB.rif, telefonos: CFG.CLUB.telefonos, email: CFG.CLUB.email, url: CFG.CLUB.urlPublica, whatsapp: c.whatsappAdmin, cuentaPago: c.cuentaPago || '' }; };
  /* Valores de la plantilla oficial de WhatsApp, en orden */
  const variables = f => [pila(f.nombre), detalle(f).slice(0, 300), plata(f.total) + ' USD', estadoTxt(f).toLowerCase()];
  const API = { plan, correo, mensaje, club, variables, REGLAS, plata, tel, estadoTxt, ZONA: 'America/Caracas' };
  if (enNodo) module.exports = API; else raiz.COBROS = API;
})(typeof window !== 'undefined' ? window : globalThis);
