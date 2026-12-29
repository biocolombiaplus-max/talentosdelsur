/* ==========================================================================
   Informe mensual del atleta, sin pantalla (se puede probar con Node).
   Reúne asistencia, partidos, crecimiento y valoración del entrenador, y los
   convierte en frases que una familia entiende a la primera.
   ========================================================================== */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else g.INFORME = f(); })(this, function () {
  'use strict';
  /* id, nombre, qué mira el entrenador, meta para la casa cuando es lo que más puede mejorar */
  const ITEMS = [
    ['actitud', 'Actitud', 'Ganas, atención y respeto', 'Hablen de cómo se sintió en cada entrenamiento y celebren su esfuerzo, no solo el resultado.'],
    ['tecnica', 'Técnica', 'Pase, control y remate', 'Diez minutos diarios con el balón en casa: pase contra la pared y control con los dos pies.'],
    ['equipo', 'Trabajo en equipo', 'Comparte y apoya a los demás', 'Anímalo a felicitar a sus compañeros y a pasar el balón en los juegos con amigos.'],
    ['fisico', 'Condición física', 'Resistencia, velocidad y coordinación', 'Una hora de juego activo los días que no entrena y buen descanso en la noche.'],
    ['disciplina', 'Disciplina', 'Puntualidad, uniforme y normas', 'Dejen listo el uniforme la noche anterior y lleguen 15 minutos antes.']];
  const NIVEL = ['', 'Por mejorar', 'Va bien', 'Muy bien', 'Excelente'], n0 = (n, s, p) => n + ' ' + (n === 1 ? s : p), pila = a => (a.nombres || '').split(' ')[0], corto = a => pila(a) + ' ' + (a.apellidos || '').split(' ')[0];
  const lista = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1], V = o => Object.entries(o || {}).map(([id, v]) => Object.assign({ id }, v));
  const mesAntes = ym => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); };

  /* Solo cuentan las sesiones donde se pasó lista y que fueron después de su ingreso */
  function asistencia(a, ym, hoy, ent, desde) {
    const l = V(ent).filter(t => t.fecha.slice(0, 7) === ym && t.fecha <= hoy && t.fecha >= (desde || '') && Object.keys(t.asistencia || {}).length && (t.categoria === a.categoria || t.categoria === 'todas' || (t.asistencia || {})[a.id])).sort((x, y) => (x.fecha + x.hora).localeCompare(y.fecha + y.hora)).map(t => ({ fecha: t.fecha, tema: t.tema, vino: !!t.asistencia[a.id] }));
    const vino = l.filter(x => x.vino).length; return { l, total: l.length, vino, pct: l.length ? Math.round(vino / l.length * 100) : null };
  }
  function partidos(a, ym, hoy, ps) {
    const l = V(ps).filter(p => p.estado === 'finalizado' && p.fecha.slice(0, 7) === ym && p.fecha <= hoy).map(p => {
      const ev = V(p.eventos), al = p.alineacion || {}, tit = Object.values(al.puestos || {}).includes(a.id), entra = ev.some(e => e.tipo === 'cambio' && e.entraId === a.id), c = t => ev.filter(e => e.tipo === t && e.jugadorId === a.id).length, conv = !!(p.convocados || {})[a.id], g = c('gol'), as = ev.filter(e => e.asistenciaId === a.id).length, act = g + as + c('amarilla') + c('roja') > 0 || ev.some(e => e.tipo === 'cambio' && e.jugadorId === a.id), mvp = !!p.mvp && p.mvp === corto(a);
      const jugo = tit || entra || act || mvp; return { id: p.id, fecha: p.fecha, rival: p.rival, gf: +p.gf || 0, gc: +p.gc || 0, suyo: p.categoria === a.categoria || conv || jugo, conv: conv || jugo, jugo, tit, entra, g, as, am: c('amarilla'), ro: c('roja'), mvp, modo: tit ? 'Titular' : entra ? 'Entró de cambio' : jugo ? 'Jugó' : conv ? 'Convocado' : 'No fue convocado' };
    }).filter(p => p.suyo).sort((x, y) => x.fecha.localeCompare(y.fecha)), s = k => l.reduce((t, p) => t + (+p[k] || 0), 0);
    return { l, grupo: l.length, conv: s('conv'), jugo: s('jugo'), tit: s('tit'), goles: s('g'), pases: s('as'), amarillas: s('am'), rojas: s('ro'), figura: s('mvp'), ceros: l.filter(p => p.jugo && p.gc === 0).length };
  }
  /* o: {a, ym, hoy, entrenamientos, partidos, nutri: evaluaciones ordenadas, valor: lo que guardó el entrenador} */
  function datos(o) {
    const { a, ym, hoy } = o, nom = pila(a), desde = o.desde || '', A = asistencia(a, ym, hoy, o.entrenamientos, desde), ant = asistencia(a, mesAntes(ym), hoy, o.entrenamientos, desde), P = partidos(a, ym, hoy, o.partidos), v = (o.valor || {}).valor || {}, por = /portero/i.test(a.posicion || '');
    const nu = (o.nutri || []).filter(e => e.estado && e.fecha.slice(0, 7) <= ym), u = nu.filter(e => e.fecha.slice(0, 7) === ym && !e.ficha).pop() || null, pv = u ? nu.filter(e => e.fecha < u.fecha && !e.ficha).pop() || null : null;
    const val = ITEMS.map(i => ({ id: i[0], t: i[1], d: i[2], meta: i[3], n: +v[i[0]] || 0 })).filter(x => x.n), prom = val.length ? val.reduce((t, x) => t + x.n, 0) / val.length : 0, mejor = val.slice().sort((x, y) => y.n - x.n)[0], baja = val.slice().sort((x, y) => x.n - y.n)[0];
    const L = []; if (A.total >= 3 && A.pct === 100) L.push(['cal', 'Asistencia perfecta', 'Vino a ' + n0(A.total, 'entrenamiento', 'entrenamientos') + ' de ' + A.total]); if (P.figura) L.push(['star', 'Figura del partido', P.figura > 1 ? P.figura + ' veces en el mes' : 'Contra ' + P.l.find(p => p.mvp).rival]); if (P.goles) L.push(['ball', n0(P.goles, 'gol', 'goles'), P.goles > 2 ? '¡Qué puntería!' : 'Para celebrar en casa']); if (P.pases) L.push(['users', n0(P.pases, 'pase de gol', 'pases de gol'), 'Hizo jugar al equipo']); if (por && P.ceros) L.push(['shield', 'Arco en cero', P.ceros > 1 ? P.ceros + ' partidos' : '1 partido']);
    if (ant.pct != null && A.pct != null && A.pct - ant.pct >= 15) L.push(['chart', 'Mejoró su asistencia', 'De ' + ant.pct + '% a ' + A.pct + '%']); if (u && pv && u.estatura - pv.estatura >= 0.5) L.push(['regla', 'Creció ' + String(Math.round((u.estatura - pv.estatura) * 10) / 10).replace('.', ',') + ' cm', 'Desde la medición anterior']); if (mejor && mejor.n === 4) L.push(['star', 'Excelente en ' + mejor.t.toLowerCase(), 'Según su entrenador']);
    const hay = A.total || P.conv || val.length || u, gran = A.pct != null && A.pct >= 90 && (!prom || prom >= 2.8), titulo = !hay ? 'Un mes con poca actividad' : gran ? '¡Un gran mes de ' + nom + '!' : A.pct != null && A.pct < 60 ? nom + ' puede venir más' : 'Un buen mes de ' + nom;
    const fr = []; if (A.total) fr.push('Vino a ' + A.vino + ' de ' + n0(A.total, 'entrenamiento', 'entrenamientos')); if (P.jugo) fr.push('jugó ' + n0(P.jugo, 'partido', 'partidos')); else if (P.conv) fr.push('fue a ' + n0(P.conv, 'convocatoria', 'convocatorias')); if (P.goles) fr.push('hizo ' + n0(P.goles, 'gol', 'goles')); const frase = fr.length ? lista(fr).replace(/^./, c => c.toUpperCase()) + '.' : 'Este mes no hay entrenamientos ni partidos registrados.';
    const meta = (o.valor || {}).meta || (A.pct != null && A.pct < 75 ? 'Venir a todos los entrenamientos del próximo mes.' : baja && baja.n < 4 ? baja.meta : 'Mantener el ritmo y seguir disfrutando del juego.');
    return { a, ym, nom, A, ant, P, por, u, pv, val, prom, logros: L.slice(0, 4), titulo, frase, meta, nota: (o.valor || {}).nota || '', autor: (o.valor || {}).por || '', hay: !!hay, listo: val.length === ITEMS.length };
  }
  /* Borrador del mensaje a partir de los datos; el entrenador lo cambia si quiere */
  function sugerir(d) {
    const s = [], al = d.val.slice().sort((x, y) => y.n - x.n), m = al[0], b = al[al.length - 1];
    if (d.A.pct != null) s.push(d.A.pct >= 90 ? d.nom + ' fue constante todo el mes y se nota en la cancha.' : d.A.pct >= 70 ? d.nom + ' tuvo buena asistencia este mes.' : 'Nos hizo falta ver más a ' + d.nom + ' en los entrenamientos: la constancia es lo que más ayuda a progresar.');
    if (d.P.figura) s.push('Fue figura en el partido contra ' + d.P.l.find(p => p.mvp).rival + '.'); else if (d.P.goles) s.push('Aportó ' + n0(d.P.goles, 'gol', 'goles') + ' al equipo.'); else if (d.P.jugo) s.push('Cumplió en ' + n0(d.P.jugo, 'partido', 'partidos') + ' con el equipo.');
    if (m && m.n >= 3) s.push('Lo que mejor hace: ' + m.t.toLowerCase() + '.'); if (b && b !== m && b.n < 3) s.push('Vamos a trabajar más en ' + b.t.toLowerCase() + '.'); s.push('¡Gracias a la familia por el apoyo!'); return s.join(' ');
  }
  return { ITEMS, NIVEL, datos, sugerir, asistencia, partidos, mesAntes };
});
