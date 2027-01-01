/* ==========================================================================
   Cuentas y textos del equipo (delegadas). Sin pantalla: se prueba con Node.
   Una actividad es un partido, un viaje, una reunión u otro cobro del grupo.
   ========================================================================== */
(function (raiz, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else raiz.GRUPO = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const r2 = n => Math.round((+n || 0) * 100) / 100, L = o => Object.entries(o || {}).map(([id, v]) => Object.assign({ id }, v)), suma = l => r2(l.reduce((t, x) => t + (+x.monto || 0), 0));
  const usd = n => (n < 0 ? '-' : '') + '$' + Math.abs(r2(n)).toLocaleString('es-VE', { minimumFractionDigits: Math.abs(r2(n) % 1) > .004 ? 2 : 0, maximumFractionDigits: 2 });
  const TIPOS = { partido: 'Partido', viaje: 'Viaje', reunion: 'Reunión', otro: 'Otro cobro' };
  const GASTOS = [['arbitraje', 'Árbitros'], ['hidratacion', 'Hidratación'], ['transporte', 'Transporte'], ['comida', 'Comida'], ['hospedaje', 'Hospedaje'], ['otro', 'Otro gasto']], gasto = k => (GASTOS.find(g => g[0] === k) || GASTOS[5])[1];
  const LISTA = [['permisos', 'Permisos de viaje firmados', 'Un permiso por cada menor de edad'], ['cedulas', 'Cédulas y carnets', 'Originales en una sola carpeta'], ['transporte', 'Transporte confirmado', 'Hora, punto de salida y teléfono del chofer'], ['hospedaje', 'Hospedaje confirmado', 'Solo si duermen fuera'], ['comidas', 'Comidas y alergias', 'Revisa quién no puede comer algo'], ['hidratacion', 'Hidratación', 'Agua y bebidas para la ida, el juego y el regreso'], ['uniformes', 'Uniformes completos', 'Titular, alterno y petos'], ['botiquin', 'Botiquín', 'Revisado y completo'], ['emergencia', 'Contactos de emergencia', 'Teléfono de cada familia a la mano']];

  const quienes = (a, p) => Object.keys((a && a.quienes) || (p && p.convocados) || {});
  function cuenta(a, p) {
    a = a || {}; const q = quienes(a, p), cuota = r2(a.cuota), pg = a.pagos || {}, n = id => r2((pg[id] || {}).monto), pagaron = q.filter(id => n(id) > 0 && n(id) >= cuota), parte = q.filter(id => n(id) > 0 && n(id) < cuota), faltan = q.filter(id => n(id) < cuota), entra = suma(L(pg)), sale = suma(L(a.gastos));
    return { q, cuota, entra, sale, saldo: r2(entra - sale), espera: r2(cuota * q.length), pagaron, parte, faltan, debe: r2(faltan.reduce((t, id) => t + cuota - n(id), 0)) };
  }
  const caja = l => { const e = suma(l.map(x => ({ monto: cuenta(x).entra }))), s = suma(l.map(x => ({ monto: cuenta(x).sale }))); return { entra: e, sale: s, saldo: r2(e - s) }; };
  /* Gastos juntos por concepto, para el informe */
  const porConcepto = a => { const m = {}; L((a || {}).gastos).forEach(g => { const t = g.detalle ? gasto(g.concepto) + ', ' + g.detalle : gasto(g.concepto); m[t] = r2((m[t] || 0) + +g.monto); }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  /* Lo que reparte cada quien si el viaje cuesta tanto; se redondea a medio dólar hacia arriba */
  const cuotaDe = (total, n) => n > 0 && total > 0 ? Math.ceil(r2(total) / n * 2 - 1e-9) / 2 : 0;
  const aUSD = (m, bs, tasa) => r2(bs ? (tasa > 0 ? m / tasa : 0) : m);

  /* El día de partido, paso a paso. Cada paso dice si está listo */
  function pasos(p, a, extra) {
    const c = cuenta(a, p), n = Object.keys(p.convocados || {}).length, as = Object.keys(p.asistencia || {}).length, ev = Object.keys(p.eventos || {}).length, fin = p.estado === 'finalizado', viv = p.estado === 'en_vivo' || p.estado === 'descanso';
    return [
      { f: 'Antes', k: 'conv', t: 'Convocatoria', ok: n > 0, d: n ? n + ' convocados' : 'Elige quiénes van' },
      { f: 'Antes', k: 'aviso', t: 'Avisar a las familias', ok: !!(a && a.avisado), d: a && a.avisado ? 'Enviado al grupo' : 'Hora, cancha y aporte en un solo mensaje', no: !n },
      { f: 'Antes', k: 'alin', t: 'Alineación', ok: !!p.alineacion, d: p.alineacion ? 'Formación ' + p.alineacion.formacion : 'Ayuda a armar el equipo', no: !n },
      { f: 'Durante', k: 'asis', t: 'Asistencia', ok: as > 0, d: as ? as + ' de ' + (n || as) + ' llegaron' : 'Marca quién llegó', no: !n },
      { f: 'Durante', k: 'vivo', t: 'Cambios, goles y tarjetas', ok: fin, d: fin ? 'Finalizado ' + (p.gf || 0) + ' - ' + (p.gc || 0) : viv ? 'En juego: ' + ev + (ev === 1 ? ' anotación' : ' anotaciones') : 'Abre la planilla en vivo' },
      { f: 'Después', k: 'caja', t: 'Aportes y pago de árbitros', ok: c.cuota > 0 && !c.faltan.length && c.sale > 0, d: c.cuota > 0 ? c.pagaron.length + ' de ' + c.q.length + ' aportaron. Gastos ' + usd(c.sale) : 'Recoge el aporte y anota los gastos' },
      { f: 'Después', k: 'informe', t: 'Informe a los padres', ok: !!(extra && extra.publicado), d: extra && extra.publicado ? 'Enviado y publicado' : 'Cuentas claras en un mensaje', no: !(c.entra || c.sale) }
    ];
  }
  /* Lo deportivo de cada jugador en los partidos */
  function jugadores(pl, partidos, entrenos, hoy) {
    return pl.map(s => {
      const x = { id: s.id, pj: 0, conv: 0, g: 0, a: 0, am: 0, r: 0, ent: 0, de: 0 };
      partidos.filter(p => p.estado === 'finalizado').forEach(p => {
        const ev = L(p.eventos); if ((p.convocados || {})[s.id]) x.conv++; const ti = Object.values((p.alineacion || {}).puestos || {}).includes(s.id), en = ev.some(e => e.tipo === 'cambio' && e.entraId === s.id); if (ti || en) x.pj++;
        ev.forEach(e => { if (e.jugadorId === s.id) { if (e.tipo === 'gol') x.g++; if (e.tipo === 'amarilla') x.am++; if (e.tipo === 'roja') x.r++; } if (e.asistenciaId === s.id) x.a++; });
      });
      entrenos.filter(t => t.fecha <= hoy && Object.keys(t.asistencia || {}).length && (t.categoria === s.categoria || t.categoria === 'todas')).forEach(t => { x.de++; if (t.asistencia[s.id]) x.ent++; });
      x.pct = x.de ? Math.round(x.ent / x.de * 100) : null; return x;
    });
  }

  /* ───── Mensajes ───── */
  const aviso = (o) => '⚽ *PARTIDO ' + o.club.toUpperCase() + '*\n' + o.cat + ' contra ' + o.p.rival + '\n\n📅 ' + o.fecha + '\n⏰ Juego: ' + (o.p.hora || 'por confirmar') + (o.llegada ? '\n🕐 Llegar a las: ' + o.llegada : '') + '\n📍 ' + (o.p.sede || 'Cancha por confirmar') + (o.p.uniforme ? '\n👕 Uniforme ' + o.p.uniforme.toLowerCase() : '') + (o.cuota > 0 ? '\n💵 Aporte por jugador: ' + usd(o.cuota) + (o.para ? ' (' + o.para + ')' : '') : '') + '\n\n*Convocados:*\n' + o.nombres.map(n => '• ' + n).join('\n') + '\n\nResponde en el grupo si asistes. ¡Gracias por el apoyo!';
  const informe = o => { const c = o.c; return '📋 *CUENTAS DEL EQUIPO*\n' + o.cat + '\n' + o.titulo + ', ' + o.fecha + '\n\n💵 *Aportes:* ' + usd(c.entra) + '\n' + c.pagaron.length + ' de ' + c.q.length + ' jugadores' + (c.parte.length ? ' y ' + c.parte.length + ' con abono' : '') + (c.cuota ? ', ' + usd(c.cuota) + ' cada uno' : '') + '\n\n🧾 *Gastos:* ' + usd(c.sale) + (o.gastos.length ? '\n' + o.gastos.map(g => '• ' + g[0] + ': ' + usd(g[1])).join('\n') : '') + '\n\n' + (c.saldo >= 0 ? '✅ *Quedó a favor:* ' : '⚠️ *Faltó por cubrir:* ') + usd(Math.abs(c.saldo)) + '\n💼 *En la caja del equipo:* ' + usd(o.caja) + (o.nombres && o.nombres.length ? '\n\n*Aportaron:* ' + o.nombres.join(', ') : '') + '\n\nGracias a todas las familias. ' + o.por; };
  const viaje = o => { const a = o.a; return '🚌 *VIAJE: ' + String(a.titulo || '').toUpperCase() + '*\n' + o.cat + '\n\n📍 Destino: ' + (a.lugar || 'por confirmar') + '\n📅 Salida: ' + o.fecha + (a.hora ? ', ' + a.hora : '') + (a.punto ? '\n🚩 Nos vemos en: ' + a.punto : '') + (o.regreso ? '\n🔙 Regreso: ' + o.regreso + (a.horaRegreso ? ', ' + a.horaRegreso : '') : '') + (a.transporte ? '\n🚐 Transporte: ' + a.transporte : '') + (a.hospedaje ? '\n🏨 Hospedaje: ' + a.hospedaje : '') + (+a.cuota > 0 ? '\n💵 Aporte por jugador: ' + usd(a.cuota) : '') + (a.responsable ? '\n👤 Responsable: ' + a.responsable : '') + (o.nombres.length ? '\n\n*Viajan:*\n' + o.nombres.map(n => '• ' + n).join('\n') : '') + '\n\n*Cada jugador lleva:* cédula, uniforme completo, agua y ropa de cambio. Los menores necesitan el permiso firmado.' + (a.notas ? '\n\n📝 ' + a.notas : ''); };
  const reunion = o => { const a = o.a; return (a.acuerdos ? '📝 *ACUERDOS DE LA REUNIÓN*' : '👥 *REUNIÓN DE REPRESENTANTES*') + '\n' + o.cat + '\n' + (a.titulo || '') + '\n\n📅 ' + o.fecha + (a.hora ? ', ' + a.hora : '') + '\n📍 ' + (a.lugar || 'Por confirmar') + (a.acuerdos ? '\n\n' + a.acuerdos : (a.notas ? '\n\n*Temas:*\n' + a.notas : '') + '\n\nTu presencia es importante. Confirma en el grupo.'); };
  return { TIPOS, GASTOS, LISTA, L, r2, usd, gasto, quienes, cuenta, caja, porConcepto, cuotaDe, aUSD, pasos, jugadores, aviso, informe, viaje, reunion };
});
