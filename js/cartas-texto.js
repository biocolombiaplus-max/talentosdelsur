/* ==========================================================================
   Textos de las cartas (colegio, constancia, viaje, libre), sin pantalla.
   Quién firma cada una y en qué estado va también se decide aquí.
   ========================================================================== */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else g.CARTAS = f(); })(this, function () {
  'use strict';
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const TIPOS = {
    excusa: { t: 'Excusa o permiso para estudios', d: 'Escuela, liceo o universidad. Para antes o después de faltar.', familia: true },
    constancia: { t: 'Constancia de atleta', d: 'Certifica que entrena en el club. Para becas, colegio o trámites.', familia: true },
    viaje: { t: 'Autorización de viaje', d: 'La familia autoriza un viaje con la delegación dentro del país.', familia: true },
    normas: { t: 'Normas de entrenamiento', d: 'Las aceptan la familia y el atleta.' }, convenio50: { t: 'Convenio de media beca', d: 'Firman presidencia, atleta y familia.' }, convenio100: { t: 'Convenio de exonerado', d: 'Firman presidencia, atleta y familia.' },
    libre: { t: 'Otra carta', d: 'Tú escribes el texto y sale con membrete y firmas.' } };
  const NIVELES = [['escuela', 'Escuela', 'Dirección y docentes'], ['liceo', 'Liceo o colegio', 'Dirección y coordinación'], ['universidad', 'Universidad', 'Coordinación y profesores']];
  const P = f => { const [y, m, d] = f.split('-').map(Number); return new Date(y, m - 1, d); }, limpio = t => String(t || '').replace(/\*\*/g, '').trim();
  const fecha = f => { const d = P(f); return DIA[d.getDay()] + ' ' + d.getDate() + ' de ' + MES[d.getMonth()] + ' de ' + d.getFullYear(); };
  const hora = h => { const [a, b] = h.split(':').map(Number); return (a % 12 || 12) + ':' + String(b).padStart(2, '0') + (a < 12 ? ' a. m.' : ' p. m.'); };
  const cuando = c => (!c.hasta || c.hasta === c.desde ? 'el ' + fecha(c.desde) : 'desde el ' + fecha(c.desde) + ' hasta el ' + fecha(c.hasta)) + (c.horaDesde && c.horaHasta ? ', de ' + hora(c.horaDesde) + ' a ' + hora(c.horaHasta) : '');
  const edad = (n, ref) => { if (!n) return 0; const a = P(n), b = ref ? P(ref) : new Date(); return b.getFullYear() - a.getFullYear() - (b < new Date(b.getFullYear(), a.getMonth(), a.getDate()) ? 1 : 0); };
  const nivelDe = a => { const e = edad(a.fechaNacimiento); return e < 12 ? 'escuela' : e < 18 ? 'liceo' : 'universidad'; };

  /* Quién debe firmar. La firma del alumno menor de edad es opcional */
  function firman(c, a) {
    const ad = edad(a.fechaNacimiento) >= 18, doc = ['normas', 'convenio50', 'convenio100'].includes(c.tipo), l = ['club'];
    if (c.tipo === 'constancia' || (c.tipo === 'libre' && !c.pideFamilia)) return l; if (ad) return l.concat('atleta'); return l.concat('rep', doc ? ['alumno'] : []);
  }
  const CAMPO = { club: 'firmaClub', rep: 'firmaRep', atleta: 'firmaAtleta', alumno: 'firmaAtleta' };
  const faltan = (c, a) => firman(c, a).filter(q => q !== 'alumno' && !c[CAMPO[q]]);
  const estado = (c, a) => { if (c.anulada) return 'anulada'; const f = faltan(c, a); return !f.length ? 'lista' : f.includes('club') ? 'club' : 'familia'; };

  /* x: {nombre, doc, cat, repCi, club, hoy} ya formateados. Devuelve {titulo, para, parrafos} con **negritas** */
  function texto(c, a, x) {
    const ad = edad(a.fechaNacimiento) >= 18, N = '**' + x.nombre + '**', D = '**' + x.doc + '**', rep = '**' + limpio(a.repNombre) + '**, C.I. **' + x.repCi + '**', pasada = !!c.desde && (c.hasta || c.desde) < x.hoy, inst = limpio(c.institucion), act = limpio(c.motivo), lug = limpio(c.lugar), varios = c.hasta && c.hasta !== c.desde, horas = c.horaDesde && c.horaHasta;
    if (c.tipo === 'excusa') return { titulo: pasada ? 'Justificativo de inasistencia' : 'Permiso para actividad deportiva', para: [(NIVELES.find(n => n[0] === c.nivel) || NIVELES[1])[2], inst || 'Institución educativa'], parrafos: [
      'Reciban un cordial saludo. Hacemos constar que ' + N + ', ' + D + (limpio(a.anioEstudio) ? ', estudiante de **' + limpio(a.anioEstudio) + '** en esa institución' : ', estudiante de esa institución') + ', es atleta de la **' + x.club + '** en la categoría **' + x.cat + '**.',
      (pasada ? 'Su inasistencia a clases **' + cuando(c) + '** se debió a su participación en ' : 'Solicitamos permiso para que ' + (horas ? 'se ausente' : 'falte a clases') + ' **' + cuando(c) + '** por su participación en ') + '**' + act + '**' + (lug ? ', en ' + lug : '') + '.',
      'Agradecemos justificar ' + (varios ? 'estas inasistencias' : 'esta inasistencia') + ' y permitirle presentar las evaluaciones y actividades que correspondan. Para nosotros el estudio y el deporte van de la mano.' ].concat(limpio(c.nota) ? [limpio(c.nota)] : [], ad ? [] : ['Yo, ' + rep + ', en mi carácter de representante legal, conozco esta actividad, autorizo su participación y respaldo esta solicitud.']) };
    if (c.tipo === 'constancia') return { titulo: 'Constancia de atleta', para: [inst || 'A quien pueda interesar'], parrafos: [
      'La **' + x.club + '** hace constar que ' + N + ', ' + D + ', es atleta activo de esta institución en la categoría **' + x.cat + '**' + (limpio(c.horario) ? ' y entrena **' + limpio(c.horario) + '**' : '') + '.', ].concat(limpio(c.nota) ? [limpio(c.nota)] : [], ['Constancia que se expide a solicitud de la parte interesada' + (limpio(c.motivo) ? ', para ' + act : '') + '.']) };
    if (c.tipo === 'viaje') return { titulo: 'Autorización de viaje', para: [x.club], parrafos: [
      'Yo, ' + rep + ', en mi carácter de representante legal de ' + N + ', ' + D + ', **autorizo su viaje a ' + lug + '**, ' + cuando(c) + ', con la delegación de la **' + x.club + '**, para participar en **' + act + '**.',
      'Durante el viaje estará bajo el cuidado de **' + limpio(c.responsable) + '**' + (limpio(c.responsableCi) ? ', C.I. **' + limpio(c.responsableCi) + '**' : '') + (limpio(c.transporte) ? '. Transporte: ' + limpio(c.transporte) : '') + '.',
      'En caso de emergencia autorizo que reciba atención médica y pido que me avisen de inmediato' + (limpio(a.repTelefono) ? ' al ' + limpio(a.repTelefono) : '') + '.', 'El club se compromete a acompañar al atleta durante todo el viaje y a entregarlo al regreso a su representante o a la persona autorizada en su ficha.' ].concat(limpio(c.nota) ? [limpio(c.nota)] : []) };
    if (c.tipo === 'libre') return { titulo: limpio(c.asunto) || 'Carta', para: [inst || 'A quien pueda interesar'], parrafos: limpio(c.texto).split(/\n+/).map(t => t.trim()).filter(Boolean) };
    return { titulo: TIPOS[c.tipo].t, para: [], parrafos: [c.tipo === 'normas' ? 'Normas de entrenamiento del club para el atleta y su familia.' : 'Exoneración del ' + (c.tipo === 'convenio50' ? '50%' : '100%') + ' de la mensualidad. Abre el documento para leer las cláusulas completas.'] };
  }
  return { TIPOS, NIVELES, CAMPO, firman, faltan, estado, texto, cuando, fecha, hora, edad, nivelDe, DIA };
});
