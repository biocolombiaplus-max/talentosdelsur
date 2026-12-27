/* ==========================================================================
   Cálculos de cuentas que usan por igual la app (navegador) y el envío
   automático (servidor). Aquí no se lee ni se guarda nada.
   ========================================================================== */
(function (raiz) {
  'use strict';
  const r2 = n => Math.round((+n || 0) * 100) / 100, lista = o => Object.entries(o || {}).map(([id, v]) => Object.assign({ id }, v));

  /* cuentas/{id} = { perfil:{tipo}, cargos:{}, abonos:{} }
     Cada abono puede decir a qué cargo aplica; lo demás se reparte del
     cargo más antiguo al más nuevo. Lo que sobra es saldo a favor. */
  function estadoCuenta(cta, hoy) {
    cta = cta || {};
    const cargos = lista(cta.cargos).map(c => Object.assign({ pagado: 0 }, c)).sort((a, b) => ((a.vence || a.fecha || '') + (a.creado || 0)).localeCompare((b.vence || b.fecha || '') + (b.creado || 0)));
    const abonos = lista(cta.abonos).sort((a, b) => ((a.fecha || '') + (a.creado || 0)).localeCompare((b.fecha || '') + (b.creado || 0)));
    let libre = 0;
    abonos.forEach(a => {
      let q = +a.monto || 0;
      Object.entries(a.aplica || {}).forEach(([k, v]) => { const c = cargos.find(x => x.id === k); if (!c) return; const m = Math.min(+v || 0, r2(c.monto - c.pagado), q); if (m > 0) { c.pagado = r2(c.pagado + m); q = r2(q - m); } });
      libre = r2(libre + q);
    });
    cargos.forEach(c => { const m = Math.min(libre, r2(c.monto - c.pagado)); if (m > 0) { c.pagado = r2(c.pagado + m); libre = r2(libre - m); } });
    cargos.forEach(c => { c.debe = r2(c.monto - c.pagado); c.estado = c.debe <= 0 ? 'pagado' : (c.vence && c.vence < hoy) ? 'mora' : c.pagado > 0 ? 'abonado' : 'pendiente'; });
    const pend = cargos.filter(c => c.debe > 0), sum = (l, k) => r2(l.reduce((t, x) => t + (+x[k] || 0), 0));
    return { cargos, abonos, pendientes: pend, debe: sum(pend, 'debe'), mora: sum(pend.filter(c => c.estado === 'mora'), 'debe'), favor: libre, pagado: sum(abonos, 'monto'), perfil: (cta.perfil && cta.perfil.tipo) || 'regular' };
  }

  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  /* Cobros de un mes para los atletas activos que aún no lo tienen */
  function mensualidades({ atletas, cuentas, cfg, perfiles, ym, por, ahora }) {
    const o = { up: {}, n: 0, t: 0, ya: 0, libre: 0 }, val = +cfg.mensualidad || 0;
    lista(atletas).filter(a => a.estado === 'activo').forEach(a => {
      const c = (cuentas || {})[a.id] || {}, m = r2(val * (perfiles[(c.perfil || {}).tipo] || perfiles.regular).paga.mensualidad);
      if (!m) { o.libre++; return; } if ((c.cargos || {})['mens-' + ym]) { o.ya++; return; }
      o.n++; o.t = r2(o.t + m);
      o.up['cuentas/' + a.id + '/cargos/mens-' + ym] = { tipo: 'mensualidad', concepto: 'Mensualidad ' + MESES[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4), monto: m, fecha: ym + '-01', vence: ym + '-' + String(+cfg.diaVence || 5).padStart(2, '0'), periodo: ym, creado: ahora, por };
    });
    return o;
  }
  const API = { estadoCuenta, mensualidades, MESES, r2, lista };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.CALCULO = API;
})(typeof window !== 'undefined' ? window : globalThis);
