/* Datos de prueba del plan de entrenamiento: seis semanas de sesiones cerradas y evaluadas, y la semana en curso */
window.demoPlan = function (DB, U, C) {
  'use strict';
  const P = window.PLAN, E = DB._read('entrenamientos') || {}, A = DB._read('atletas') || {}, hoy = U.today(), T = C.CFG.TEMPORADA, S = {}, N = {}, L = {}, h = s => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 997; return n; };
  const lin = c => { const e = /^\d{4}$/.test(c) ? T - c : null; return P.lineaDe(e); }, act = Object.entries(A).filter(x => x[1].estado === 'activo'), mas = n => { const d = new Date(); d.setDate(d.getDate() + n); return U.iso(d); };
  const F = { nino: { 'Pase y control': 'pase', 'Definición': 'duelo', 'Salida limpia': 'pase', 'Uno contra uno': 'duelo', 'Presión tras pérdida': 'coordinacion', 'Juego en equipo': 'conduccion' }, otro: { 'Pase y control': 'amarilla', 'Definición': 'verde', 'Salida limpia': 'roja', 'Uno contra uno': 'verde', 'Presión tras pérdida': 'verde', 'Juego en equipo': 'amarilla' } };
  /* La categoría con más atletas compite en Liga Nacional en la muestra */
  const cuenta = {}; act.forEach(([, a]) => { cuenta[a.categoria] = (cuenta[a.categoria] || 0) + 1; }); const gr = (Object.entries(cuenta).filter(x => T - x[0] >= 12).sort((a, b) => b[1] - a[1])[0] || [])[0]; if (gr) L[gr] = 'nacional'; const linea = c => L[c] || lin(c), notas = ['Insistir en el control con la pierna menos hábil.', 'Muy buena energía. Subir un poco la exigencia.', '', 'Recordar las coberturas antes de atacar.'];
  Object.entries(E).forEach(([id, e]) => {
    if (e.categoria === 'todas' || e.fecha < mas(-45)) return; const li = linea(e.categoria), n = P.LINEAS[li].base === 'nino', f = F[n ? 'nino' : 'otro'][e.tema] || (n ? 'pase' : /remate|defin/i.test(e.tema) ? 'verde' : /pres/i.test(e.tema) ? 'verde' : 'roja'), s = P.sesionDe(li, f, Math.min(P.LINEAS[li].min[1], Math.max(P.LINEAS[li].min[0], +e.duracion || 0))), k = h(id);
    if (e.fecha < hoy && !Object.keys(e.asistencia || {}).length) return; s.por = 'Profe Demo'; s.creado = Date.now(); if (e.fecha < hoy) { const c = P.critDe(li); s.real = s.bloques.map((b, i) => Math.max(1, b.min + (k + i) % 3 - 1)); s.crit = {}; c.forEach((x, i) => { s.crit[x[0]] = i === c.length - 1 ? 1 + (k + i) % 3 : 2 + (k + i * 7) % 3; }); s.esf = [4, 6, 6, 8][k % 4]; s.nota = notas[k % 4]; s.hecha = U.parseDate(e.fecha).getTime() + 64e6; s.cerro = 'Profe Demo'; } S[id] = s;
  });
  /* Una sesión para hoy, lista para probar el modo cancha */
  if (gr && !Object.values(E).some(e => e.fecha === hoy && e.categoria === gr)) { const s = P.sesionDe('nacional', 'roja', 90); s.por = 'Profe Demo'; s.creado = Date.now(); S.planhoy = s; DB._write('entrenamientos/planhoy', { categoria: gr, fecha: hoy, hora: '16:00', tema: 'Salida limpia', lugar: 'Cancha principal', duracion: 90, entrenador: 'Profe Demo', creado: Date.now() }); }
  act.forEach(([id]) => { const k = h(id) % 10; if (k < 9) N[id] = k < 3 ? 'A' : k < 7 ? 'B' : 'C'; });
  DB._write('plan', { sesiones: S, niveles: N, lineas: L }); DB._write('config/publico/planDemo', true); DB._save();
};
