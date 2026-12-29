/* ==========================================================================
   Cálculo de nómina para Venezuela, sin pantalla (se puede probar con Node).
   Los montos se pactan en USD y se liquidan en Bs. a la tasa de la nómina.
   Base: LOTTT (2012) y normas de IVSS, BANAVIH, INCES, SENIAT y Ley de
   Protección de las Pensiones. Todos los valores se editan en Ajustes y los
   debe confirmar el contador del club.
   ========================================================================== */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else g.NOMINA = f(); })(this, function () {
  'use strict';
  const BASE = {
    frecuencia: 'quincenal', legal: true, salarioMinimo: 130, cestaticket: 40, baseMinPension: 240, ut: 43,
    ssoTrab: 4, ssoPat: 9, ssoTope: 5, rpeTrab: 0.5, rpePat: 2, rpeTope: 10, faovTrab: 1, faovPat: 2,
    incesTrab: 0.5, incesPat: 2, incesDesde: 5, pensiones: 9, islrHon: 3, diasAguinaldo: 30, diasBonoVac: 15, diasVac: 15
  };
  const r2 = n => Math.round((n + Number.EPSILON * Math.sign(n)) * 100) / 100, sum = (l, k) => r2(l.reduce((t, x) => t + (x[k] || 0), 0));
  const cfgDe = c => { const o = Object.assign({}, BASE); Object.entries(c || {}).forEach(([k, v]) => { if (v !== '' && v != null) o[k] = v; }); return o; };
  const pad = n => String(n).padStart(2, '0'), finMes = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(), D = f => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));

  /* tipo: q1 y q2 (quincenas), mes, aguinaldo, vacacional */
  function periodo(ym, tipo) { const f = finMes(ym), a = tipo === 'q2' ? 16 : 1, b = tipo === 'q1' ? 15 : f; return { ym, tipo, desde: ym + '-' + pad(a), hasta: ym + '-' + pad(b), dias: tipo === 'mes' ? 30 : 15 }; }
  function lunes(a, b) { let n = 0; for (let t = D(a); t <= D(b); t += 864e5) if (new Date(t).getUTCDay() === 1) n++; return n; }
  const max = (a, b) => a > b ? a : b, min = (a, b) => a < b ? a : b;
  /* Tramo trabajado dentro del periodo. El mes de nómina tiene 30 días */
  function tramo(p, per) {
    const a = max(per.desde, p.ingreso || per.desde), b = min(per.hasta, p.salida || per.hasta); if (a > b) return null;
    const fin = finMes(per.ym), com = f => { const d = +f.slice(8, 10); return d === fin ? 30 : Math.min(d, 30); };
    return { desde: a, hasta: b, dias: Math.min(per.dias, com(b) - Math.min(+a.slice(8, 10), 30) + 1), lunes: lunes(a, b) };
  }
  /* Años y meses completos de servicio */
  function servicio(ing, f) { if (!ing || ing > f) return { anios: 0, meses: 0, total: 0 }; let m = (+f.slice(0, 4) - +ing.slice(0, 4)) * 12 + (+f.slice(5, 7) - +ing.slice(5, 7)); if (+f.slice(8, 10) < +ing.slice(8, 10) && +f.slice(8, 10) !== finMes(f.slice(0, 7))) m--; m = Math.max(0, m); return { anios: Math.floor(m / 12), meses: m % 12, total: m }; }
  /* Reparto del pago mensual: lo que no es cestaticket ni bono es salario */
  function reparto(p, c) { const t = +p.mensual || 0; if (p.vinculo !== 'laboral') return { total: t, salario: t, cesta: 0, bono: 0 }; const cesta = p.cesta === false ? 0 : +c.cestaticket, bono = +p.bono || 0; return { total: t, cesta, bono, salario: r2(t - cesta - bono) }; }
  const diasBono = (p, c, f) => Math.min(30, +c.diasBonoVac + Math.max(0, servicio(p.ingreso, f).anios - 1));
  /* Salario integral = normal + alícuotas de fin de año y bono vacacional */
  const integral = (s, p, c, f) => s * (1 + c.diasAguinaldo / 360 + diasBono(p, c, f) / 360);

  /* ── Recibo de una persona ── nov: {faltas, horas, feriados, extra, extraT, prestamo} */
  function recibo(p, per, cfg, tasa, nov, nLab) {
    const c = cfgDe(cfg), n = nov || {}, R = reparto(p, c), asig = [], ded = [], pat = [], av = []; tasa = +tasa || 0;
    const L = (l, id, t, det, usd) => { if (usd > 0) l.push({ id, t, det: det || '', usd: r2(usd), bs: r2(usd * tasa) }); }, B = (l, id, t, det, bs) => { if (bs > 0.004) l.push({ id, t, det: det || '', bs: r2(bs), usd: tasa ? r2(bs / tasa) : 0 }); };
    const tr = tramo(p, per), lab = p.vinculo === 'laboral', reg = ['q1', 'q2', 'mes'].includes(per.tipo); if (!tr) return null; const sd = R.salario / 30; let dias = 0;
    if (reg) {
      dias = Math.max(0, tr.dias - (+n.faltas || 0));
      if (lab) {
        L(asig, 'salario', 'Salario', dias + (dias === 1 ? ' día' : ' días'), sd * dias); L(asig, 'horas', 'Horas extra', n.horas + ' h con 50% de recargo', sd / 8 * 1.5 * (+n.horas || 0)); L(asig, 'feriados', 'Domingos o feriados trabajados', n.feriados + (+n.feriados === 1 ? ' día' : ' días') + ' con 50% de recargo', sd * 1.5 * (+n.feriados || 0));
      } else L(asig, 'honorarios', 'Honorarios profesionales', dias + (dias === 1 ? ' día' : ' días'), sd * dias);
      L(asig, 'extra', n.extraT || 'Bonificación especial', '', +n.extra || 0);
      if (lab) { L(asig, 'cesta', 'Cestaticket socialista', dias + (dias === 1 ? ' día' : ' días') + ', sin incidencia salarial', R.cesta / 30 * dias); L(asig, 'bono', 'Bono no salarial', dias + (dias === 1 ? ' día' : ' días'), R.bono / 30 * dias); }
    } else if (!lab) return null;
    else if (per.tipo === 'aguinaldo') { const ini = max(per.ym.slice(0, 4) + '-01-01', p.ingreso || ''), m = Math.min(12, mesesDe(ini, per.ym.slice(0, 4) + '-12-31')); dias = r2(c.diasAguinaldo * m / 12); L(asig, 'aguinaldo', 'Bonificación de fin de año', dias + ' días por ' + m + (m === 1 ? ' mes' : ' meses'), sd * dias); }
    else { const s = servicio(p.ingreso, per.hasta); if (!s.anios) return null; dias = diasBono(p, c, per.hasta); L(asig, 'vacacional', 'Bono vacacional', dias + ' días, año ' + s.anios + ' de servicio', sd * dias); }
    const de = id => { const x = asig.find(a => a.id === id); return x ? x.bs : 0; }, salarial = r2(['salario', 'horas', 'feriados', 'extra', 'aguinaldo', 'vacacional'].reduce((t, k) => t + de(k), 0));
    if (lab && c.legal) {
      const sem = k => Math.min(R.salario * tasa * 12 / 52, c.salarioMinimo * k * 12 / 52);
      if (reg) {
        const activos = dias > 0 ? tr.lunes : 0, lu = activos + ' lunes', inte = integral(salarial, p, c, per.hasta);
        B(ded, 'sso', 'Seguro Social (IVSS)', pc(c.ssoTrab) + ', ' + lu, sem(c.ssoTope) * c.ssoTrab / 100 * activos); B(ded, 'rpe', 'Régimen Prestacional de Empleo', pc(c.rpeTrab) + ', ' + lu, sem(c.rpeTope) * c.rpeTrab / 100 * activos); B(ded, 'faov', 'Ahorro habitacional (FAOV)', pc(c.faovTrab) + ' del salario integral', inte * c.faovTrab / 100);
        B(pat, 'sso', 'Seguro Social (IVSS)', pc(c.ssoPat), sem(c.ssoTope) * c.ssoPat / 100 * activos); B(pat, 'rpe', 'Régimen Prestacional de Empleo', pc(c.rpePat), sem(c.rpeTope) * c.rpePat / 100 * activos); B(pat, 'faov', 'Ahorro habitacional (FAOV)', pc(c.faovPat), inte * c.faovPat / 100);
        if (nLab >= c.incesDesde) B(pat, 'inces', 'INCES', pc(c.incesPat), r2(de('salario') + de('horas') + de('feriados')) * c.incesPat / 100);
      } else if (per.tipo === 'aguinaldo' && nLab >= c.incesDesde) B(ded, 'inces', 'INCES', pc(c.incesTrab) + ' de la bonificación', salarial * c.incesTrab / 100);
      B(pat, 'pensiones', 'Protección de las pensiones', pc(c.pensiones), Math.max(sum(asig, 'bs'), reg ? c.baseMinPension * tasa * tr.dias / 30 : 0) * c.pensiones / 100);
      B(ded, 'islr', 'Impuesto sobre la renta (ISLR)', pc(+p.islr || 0) + ' según planilla AR-I', salarial * (+p.islr || 0) / 100);
    }
    if (!lab && c.legal) { const bs = sum(asig, 'bs'), piso = c.ut * 83.3334; if (bs > piso) B(ded, 'islr', 'Impuesto sobre la renta (ISLR)', pc(c.islrHon) + ' menos sustraendo', (bs - piso) * c.islrHon / 100); }
    if (+n.prestamo > 0) { L(ded, 'prestamo', 'Abono a préstamo o adelanto', '', +n.prestamo); if (lab && +n.prestamo > R.salario / 3) av.push('El descuento por préstamo pasa de un tercio del salario mensual, el máximo que permite la ley.'); }
    const o = { dias, lunes: tr.lunes, salarioMes: R.salario, asig, ded, pat, asigBs: sum(asig, 'bs'), asigUsd: sum(asig, 'usd'), dedBs: sum(ded, 'bs'), dedUsd: sum(ded, 'usd'), patBs: sum(pat, 'bs'), patUsd: sum(pat, 'usd'), avisos: av };
    o.netoBs = r2(o.asigBs - o.dedBs); o.netoUsd = r2(o.asigUsd - o.dedUsd); if (o.netoBs < 0) av.push('Los descuentos son mayores que el pago.'); return o;
  }
  const pc = n => String(n).replace('.', ',') + '%';
  /* Meses entre dos fechas contando fracción de 15 días o más */
  function mesesDe(a, b) { let m = (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); if (+a.slice(8, 10) <= 16) m++; return Math.max(0, m); }

  /* ── Costo mensual real de una persona: pago, aportes del club y lo que hay que ir guardando ── */
  function costo(p, cfg, tasa, nLab, ym) {
    const c = cfgDe(cfg), per = periodo(ym, 'mes'), q = Object.assign({}, p, { ingreso: p.ingreso && p.ingreso < per.desde ? p.ingreso : per.desde, salida: null }), r = recibo(q, per, c, tasa, null, nLab), R = reparto(p, c), prov = [];
    if (p.vinculo === 'laboral') { const s = R.salario / 30, si = integral(s, p, c, per.hasta), a = servicio(p.ingreso, per.hasta).anios, dv = Math.min(30, +c.diasVac + Math.max(0, a - 1)); prov.push({ id: 'prestaciones', t: 'Prestaciones sociales', usd: r2(si * (5 + Math.min(30, Math.max(0, a - 1) * 2) / 12)) }, { id: 'aguinaldo', t: 'Bonificación de fin de año', usd: r2(s * c.diasAguinaldo / 12) }, { id: 'vacacional', t: 'Bono vacacional', usd: r2(s * diasBono(p, c, per.hasta) / 12) }, { id: 'vacaciones', t: 'Vacaciones', usd: r2(s * dv / 12), incluido: true }); }
    const pv = r2(prov.filter(x => !x.incluido).reduce((t, x) => t + x.usd, 0)); return { R, r, prov, pago: R.total, aportes: r.patUsd, provision: pv, total: r2(R.total + r.patUsd + pv) };
  }
  /* ── Lo acumulado a una fecha con el salario de hoy. Estimado, sin intereses ni anticipos ── */
  function acumulado(p, cfg, f) {
    if (p.vinculo !== 'laboral' || !p.ingreso || p.ingreso > f) return null; const c = cfgDe(cfg), R = reparto(p, c), s = R.salario / 30, si = integral(s, p, c, f), v = servicio(p.ingreso, f), a = v.anios;
    let dg = Math.floor(v.total / 3) * 15; for (let k = 2; k <= a; k++) dg += Math.min(30, (k - 1) * 2); const dr = v.total < 6 && !a ? 0 : 30 * (a + (v.meses >= 6 ? 1 : 0)), dias = Math.max(dg, dr);
    const anio = f.slice(0, 4), ma = Math.min(12, Math.max(0, servicio(max(p.ingreso, anio + '-01-01'), f).total)), fr = v.meses / 12, dv = Math.min(30, +c.diasVac + a), db = Math.min(30, +c.diasBonoVac + a);
    const l = [{ t: 'Prestaciones sociales', det: dias + ' días de salario integral', usd: r2(si * dias) }, { t: 'Bonificación de fin de año', det: r2(c.diasAguinaldo * ma / 12) + ' días de ' + anio, usd: r2(s * c.diasAguinaldo * ma / 12) }, { t: 'Vacaciones y bono vacacional', det: v.meses + (v.meses === 1 ? ' mes' : ' meses') + ' del año en curso', usd: r2(s * (dv + db) * fr) }];
    return { servicio: v, l, total: sum(l, 'usd') };
  }
  /* Copia para guardar: el tipo va aparte porque las listas usan id como llave */
  const guardable = r => { const o = {}; ['asig', 'ded', 'pat'].forEach(k => { o[k] = r[k].map(x => ({ tipo: x.id, t: x.t, det: x.det, usd: x.usd, bs: x.bs })); }); ['dias', 'asigBs', 'asigUsd', 'dedBs', 'dedUsd', 'patBs', 'patUsd', 'netoBs', 'netoUsd', 'salarioMes'].forEach(k => { o[k] = r[k]; }); return o; };
  /* Revisión de la ficha antes de guardar */
  function avisos(p, cfg, tasa) {
    const c = cfgDe(cfg), R = reparto(p, c), a = []; if (p.vinculo !== 'laboral') { a.push('Si cumple horario y recibe órdenes, la ley lo considera empleado aunque cobre por honorarios.'); return a; }
    if (R.salario <= 0) a.push('El pago mensual no alcanza para cubrir el cestaticket y el bono. Sube el monto.'); else if (tasa && R.salario * tasa < c.salarioMinimo) a.push('El salario queda por debajo del mínimo de Bs. ' + c.salarioMinimo + '.');
    if (R.bono > 0) a.push('Un bono que se paga siempre puede ser considerado salario por la Inspectoría. Consúltalo con el contador.'); if (tasa && R.salario * tasa * 12 > c.ut * 1000 && !+p.islr) a.push('Por su ingreso anual le toca entregar la planilla AR-I. Pídesela y escribe aquí el porcentaje de ISLR.'); return a;
  }
  return { BASE, cfgDe, periodo, lunes, tramo, servicio, reparto, integral, recibo, costo, acumulado, avisos, guardable, r2, sum, finMes };
});
