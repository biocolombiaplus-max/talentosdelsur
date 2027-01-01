/* ==========================================================================
   Datos de demostración (ficticios). Solo se usan mientras no haya Firebase.
   ========================================================================== */
window.seedDemo = function (C, DB, AUTH) {
  'use strict';
  const { U, CFG } = C, now = Date.now(), DIA = 864e5;
  const f = n => U.iso(new Date(now + n * DIA));
  const ym = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return U.ym(d); };
  const T = { atletas: {}, adjuntos: {}, indice: {}, cuentas: {}, reportesPago: {}, torneos: {}, tarifas: {}, partidos: {}, entrenamientos: {}, usuarios: {}, finanzas: { movimientos: {} }, documentos: {}, auditoria: {}, config: {} };

  /* nombres, apellidos, nacimiento, posición, nivel, perfil económico, estado, representante, talla */
  const L = [
    ['Mateo José', 'Prueba Rincón', '2013-04-18', 'Mediocentro', 'desarrollo', 'regular', 'activo', 'Mariela Rincón', '12'],
    ['Sofía Valentina', 'Prueba Rincón', '2016-08-02', 'Extremo derecho', 'formativa', 'media', 'activo', 'Mariela Rincón', '10'],
    ['Diego Andrés', 'Ejemplo Urdaneta', '2013-01-27', 'Portero', 'desarrollo', 'regular', 'activo', 'Carla Urdaneta', '14'],
    ['Samuel David', 'Ejemplo Bracho', '2013-11-09', 'Defensa central', 'desarrollo', 'becado', 'activo', 'Rosa Bracho', '12'],
    ['Leonardo', 'Muestra Fuenmayor', '2014-03-30', 'Delantero centro', 'nacional', 'exonerado', 'activo', 'Luis Muestra', '12'],
    ['Gabriel Enrique', 'Muestra Paz', '2014-06-14', 'Lateral izquierdo', 'desarrollo', 'regular', 'activo', 'Andreína Paz', '10'],
    ['Santiago', 'Demo Villalobos', '2014-09-21', 'Mediapunta', 'desarrollo', 'regular', 'activo', 'Jorge Demo', '12'],
    ['Camila Isabel', 'Demo Áñez', '2015-02-11', 'Mediocentro', 'desarrollo', 'regular', 'activo', 'Isabel Áñez', '10'],
    ['Sebastián', 'Prueba Morillo', '2015-05-05', 'Extremo izquierdo', 'desarrollo', 'media', 'activo', 'Pedro Prueba', '10'],
    ['Emmanuel', 'Ejemplo Soto', '2019-10-17', '', 'formativa', 'regular', 'activo', 'Yulimar Soto', '6'],
    ['Isabella', 'Muestra Colina', '2020-01-23', '', 'formativa', 'regular', 'activo', 'Karina Colina', '6'],
    ['Juan Diego', 'Demo Finol', '2010-07-08', 'Segundo delantero', 'nacional', 'regular', 'activo', 'Marcos Demo', 'M'],
    ['Kevin Alejandro', 'Ejemplo Parra', '2007-12-03', 'Defensa central', 'tercera', 'exonerado', 'activo', '', 'L'],
    ['Luis Ángel', 'Muestra Ortega', '2011-03-12', 'Mediocentro defensivo', 'desarrollo', 'regular', 'activo', 'Nancy Ortega', 'S'],
    ['Adrián José', 'Demo Barboza', '2016-12-20', 'Delantero centro', 'nuevo', '', 'pendiente', 'Yelitza Barboza', '8'],
    ['Valeria', 'Ejemplo Ferrer', '2015-07-19', 'Portero', 'nuevo', '', 'pendiente', 'Tomás Ejemplo', '10']
  ];
  const nacMadre = k => { const i = L.findIndex(x => x[7] === L[k][7]); // la misma madre para los hermanos
    const d = new Date(now + i * 4 * DIA); return U.iso(new Date(1980 + i, d.getMonth(), d.getDate())); };
  const INS = 30, MEN = 25; let rec = 0;
  L.forEach((r, i) => {
    const id = 'demo' + String(i + 1).padStart(2, '0'), doc = String(30100200 + i * 1371), tel = '+58 400 000 ' + String(1001 + i), pend = r[6] === 'pendiente';
    const cat = r[4] === 'tercera' ? CFG.LIBRE.id : C.catPorNacimiento(r[2]);
    T.atletas[id] = {
      nombres: r[0], apellidos: r[1], tipoDoc: 'V', documento: doc, fechaNacimiento: i === 3 ? r[2].slice(0, 4) + U.today().slice(4) : r[2], lugarNacimiento: 'Maracaibo, Zulia', nacPais: 'Venezuela', nacEstado: 'Zulia', nacCiudad: 'Maracaibo', genero: /Sofía|Camila|Isabella|Valeria/.test(r[0]) ? 'Femenino' : 'Masculino', posicion: r[3] || null, pieHabil: i % 4 ? 'Derecha' : 'Izquierda',
      tieneSeguro: i % 3 ? 'no' : 'si', seguro: i % 3 ? null : 'Seguros de Ejemplo', seguroPoliza: i % 3 ? null : 'EJ-' + (20400 + i), seguroTelefono: i % 3 ? null : i % 2 ? '+58 800 000 1234' : '+58 400 000 9001', seguroCanal: i % 3 ? null : i % 2 ? 'Llamada' : 'Llamada y WhatsApp',
      telefono: i === 3 ? '+58 400 000 3001' : null, telefonoAutorizado: i === 3 || null,
      talla: r[8], calzado: String(29 + i % 12), estatura: 110 + i * 3, peso: 22 + i * 2, dorsal: pend ? null : i + 2, nivel: r[4], categoria: cat, competencias: C.puedeEvolucion(r[2]) ? ['desarrollo', 'evolucion'] : ['desarrollo'], casaEstudio: 'Colegio de ejemplo', anioEstudio: '5.º grado',
      direccion: 'Calle de ejemplo N.º ' + (10 + i), municipio: i % 3 ? 'Maracaibo' : 'San Francisco', parroquia: i % 3 ? 'Coquivacoa' : 'San Francisco', enfermedad: i === 5 ? 'Asma leve' : 'Ninguna', medicamento: i === 5 ? 'Salbutamol si hay crisis' : null, sangre: i % 2 ? 'O+' : 'A+',
      madreNombre: r[7] || null, madreCedula: r[7] ? '150002' + String(10 + L.findIndex(x => x[7] === r[7])) : null, madreTelefono: tel, repNombre: r[7] || null, repCedula: r[7] ? '150002' + String(10 + L.findIndex(x => x[7] === r[7])) : null, repTelefono: tel, repParentesco: r[7] ? 'Madre' : null, madreNacimiento: r[7] ? nacMadre(i) : null, repNacimiento: r[7] ? nacMadre(i) : null, repEmail: 'familia' + (i + 1) + '@ejemplo.com', emergenciaNombre: 'Contacto de ejemplo', emergenciaTelefono: '0400 000 2000', emergenciaParentesco: 'Tío(a)',
      temporada: CFG.TEMPORADA, estado: r[6], origen: 'formulario', creado: now - (pend ? i % 3 + 1 : 90 - i) * DIA, aprobadoEn: pend ? null : now - (88 - i) * DIA, radicado: CFG.CLUB.sigla + '-DEMO-' + (1001 + i), codigo: 'DEMO' + i + '-' + (4821 + i * 37)
    };
    if (/^(Luis|Jorge|Pedro|Marcos|Tomás) /.test(r[7])) { const t = T.atletas[id]; ['Nombre', 'Cedula', 'Telefono', 'Nacimiento'].forEach(k => { t['padre' + k] = t['madre' + k]; t['madre' + k] = null; }); t.repParentesco = 'Padre'; }
    if (r[7]) T.atletas[id].repEmail = 'familia' + (1 + L.findIndex(x => x[7] === r[7])) + '@ejemplo.com';
    T.indice['V-' + doc] = id;
    T.adjuntos[id] = { creado: now, codigo: T.atletas[id].codigo }; if (!pend && i > 2) T.adjuntos[id].firmaClub = { por: 'Administración', rol: 'Administrador', fecha: now - (88 - i) * DIA };
    C.LEGAL && C.LEGAL.CLAUSULAS.forEach(c => { T.atletas[id][c.id] = true; });
    if (i === 14) T.adjuntos[id].pago = { metodo: 'Pago móvil', monto: '30', fecha: f(-1), referencia: '004512' };
    if (pend) return;
    const p = CFG.PERFILES[r[5]].paga, c = { perfil: { tipo: r[5] }, cargos: {}, abonos: {} };
    if (r[5] === 'becado') c.perfil.ayuda = 'Uniforme y transporte a los juegos';
    const cargo = (k, tipo, concepto, monto, fecha, vence, ex) => { if (monto > 0) c.cargos[k] = Object.assign({ tipo, concepto, monto, fecha, vence, creado: now - 60 * DIA, por: 'Administración' }, ex); };
    const abono = (k, monto, fecha, metodo, detalle, aplica) => { rec++; const a = { monto, fecha, metodo, detalle, referencia: metodo === 'Efectivo' ? null : String(70310 + rec * 17), recibo: 'R-' + String(rec).padStart(4, '0'), creado: now - 40 * DIA + rec, por: 'Administración', aplica }; c.abonos[k] = a; T.finanzas.movimientos['ab-' + id + '-' + k] = { tipo: 'ingreso', concepto: 'Pago de atletas', detalle: U.fullName(T.atletas[id]) + ': ' + detalle, monto, fecha, metodo, atletaId: id, creado: a.creado, por: a.por }; };
    cargo('ins', 'inscripcion', 'Inscripción ' + CFG.TEMPORADA, INS * p.inscripcion, f(-85), f(-70));
    [-2, -1, 0].forEach(n => cargo('mens-' + ym(n), 'mensualidad', 'Mensualidad ' + U.ymLabel(ym(n)), MEN * p.mensualidad, ym(n) + '-01', ym(n) + '-05', { periodo: ym(n) }));
    if (i === 2 || i === 11) cargo('ant', 'deuda', 'Deuda de la temporada anterior', i === 2 ? 45 : 20, f(-88), f(-60));
    const e = C.estadoCuenta(c).debe;
    if (p.inscripcion && i !== 5) abono('a1', INS, f(-72), ['Zelle', 'Pago móvil', 'Efectivo', 'Punto de venta'][i % 4], 'Inscripción ' + CFG.TEMPORADA, { ins: INS });
    if (e && [0, 6, 7, 9, 13].includes(i)) abono('a2', e - INS - (i === 0 ? MEN : 0), f(-12 + i % 5), ['Pago móvil', 'Zelle', 'Efectivo'][i % 3], 'Mensualidades');
    T.cuentas[id] = c;
  });
  const ids = Object.keys(T.atletas), ins = l => Object.fromEntries(l.map(n => [ids[n], { fecha: f(-20), por: 'Coordinación Deportiva' }]));
  T.torneos = {
    t1: { nombre: 'Evolución: fase estatal', tipo: 'evolucion', estado: 'activo', desde: f(9), hasta: f(70), sede: 'Maracaibo', cupo: 18, categorias: ['2013', '2014', '2015'], notas: 'El campeón estatal representa a Venezuela en Paraguay.', inscritos: ins([0, 2, 3, 4, 5, 6]), creado: now },
    t2: { nombre: 'Liga Desarrollo Zulia', tipo: 'desarrollo', estado: 'activo', desde: f(-30), hasta: f(120), sede: 'Varias canchas', categorias: ['2013', '2014'], inscritos: ins([0, 2, 4, 6]), creado: now }
  };
  T.tarifas = { t1: { costo: 40, vence: f(15) }, t2: { costo: 15, vence: f(-5) } };
  [0, 2, 4].forEach(n => { T.cuentas[ids[n]].cargos['tor-t2'] = { tipo: 'torneo', concepto: 'Torneo: Liga Desarrollo Zulia', monto: 15, fecha: f(-20), vence: f(-5), torneoId: 't2', creado: now - 20 * DIA, por: 'Administración' }; });
  T.reportesPago[ids[0]] = { r1: { monto: 25, metodo: 'Pago móvil', fecha: f(-1), referencia: '118204', nota: 'Mensualidad del mes', estado: 'pendiente', creado: now - DIA, por: 'Mariela Demo' } };
  const P = (cat, rival, dia, hora, ex) => Object.assign({ categoria: cat, rival, fecha: f(dia), hora, sede: 'Cancha principal', local: true, tipo: 'Torneo', estado: 'programado', gf: 0, gc: 0, creado: now }, ex);
  const gol = (n, m) => ({ tipo: 'gol', minuto: m, jugadorId: ids[n], jugador: L[n][0].split(' ')[0] + ' ' + L[n][1].split(' ')[0], dorsal: n + 2, ts: now });
  T.partidos = {
    p1: P('2013', 'Academia Ejemplo', 4, '09:00', { torneoId: 't1', torneo: T.torneos.t1.nombre, convocados: Object.fromEntries([0, 2, 3, 4].map(n => [ids[n], true])) }),
    p2: P('2014', 'Escuela Muestra', 6, '16:00', { torneoId: 't2', torneo: T.torneos.t2.nombre, local: false }),
    p3: P('2013', 'Deportivo Prueba', -7, '09:00', { torneoId: 't2', torneo: T.torneos.t2.nombre, estado: 'finalizado', gf: 3, gc: 1, mvp: 'Mateo Prueba', eventos: { e1: gol(0, 12), e2: gol(4, 27), e3: gol(0, 41), e4: { tipo: 'golrival', minuto: 33, ts: now } } }),
    p4: P('2015', 'Club Demostración', -14, '15:30', { tipo: 'Amistoso', estado: 'finalizado', gf: 2, gc: 2, eventos: { e1: gol(8, 10), e2: gol(7, 38), e3: { tipo: 'golrival', minuto: 5, ts: now }, e4: { tipo: 'golrival', minuto: 44, ts: now } } })
  };
  const E = (cat, dia, hora, tema, as) => ({ categoria: cat, fecha: f(dia), hora, tema, lugar: 'Cancha principal', duracion: 90, entrenador: 'Profe Demo', creado: now, asistencia: as ? Object.fromEntries(as.map(n => [ids[n], true])) : null });
  T.entrenamientos = { s1: E('2013', 1, '16:00', 'Salida limpia y pase'), s2: E('2014', 2, '16:00', 'Definición'), s3: E('todas', 3, '15:00', 'Trabajo físico general'), s4: E('2013', -2, '16:00', 'Presión tras pérdida', [0, 2]), s5: E('2013', -5, '16:00', 'Transiciones', [0, 2, 3]), s6: E('2014', -4, '16:00', 'Control orientado', [4, 5]) };
  T.finanzas.movimientos.m1 = { tipo: 'egreso', concepto: 'Arbitraje', detalle: 'Liga Desarrollo', monto: 40, fecha: f(-7), metodo: 'Efectivo', creado: now, por: 'Administración' };
  T.finanzas.movimientos.m2 = { tipo: 'egreso', concepto: 'Balones e implementos', detalle: '6 balones N.º 4', monto: 72, fecha: f(-18), metodo: 'Zelle', creado: now, por: 'Administración' };
  T.config = {
    publico: { seeded: true, bootstrap: true, inscripcion: INS, mensualidad: MEN, tasa: 0, sedes: ['Cancha principal', 'Cancha auxiliar'], cuentaPago: 'Aquí van los datos de pago del club: Zelle, pago móvil y horario para pagar en efectivo.' },
    privado: { solvenciaUltima: CFG.FINANZAS.solvenciaDesde - 1, reciboUltimo: rec }
  };
  const us = {};
  C.DEMO_USERS.forEach(d => { const uid = 'demo_' + d.rol; us[d.email] = { uid, pass: C.DEMO_PASS }; T.usuarios[uid] = { nombre: d.nombre, email: d.email, rol: d.rol, activo: true, creado: now }; });
  T.usuarios.demo_representante.atletas = { [ids[0]]: true, [ids[1]]: true };
  T.usuarios.demo_entrenador.categorias = ['2013', '2014', '2015'];
  const limpia = o => { Object.keys(o).forEach(k => { if (o[k] == null) delete o[k]; else if (typeof o[k] === 'object' && !Array.isArray(o[k])) limpia(o[k]); }); return o; };
  DB._tree = limpia(T); DB._save(); AUTH._saveUsers(us);
};
/* Patrocinadores ficticios. También se agregan a los navegadores que ya tenían datos de prueba. */
window.demoPatrocinadores = function (DB) {
  'use strict';
  const X = (n, nombre, nivel, sector, logo, colorMarca, titular, beneficio, condiciones) => ({ nombre, nivel, sector, logo: 'assets/aliados/' + logo + '.png', colorMarca, titular, beneficio, condiciones, descripcion: 'Marca de ejemplo para la prueba.', whatsapp: '+58 400 000 300' + n, direccion: 'Dirección de ejemplo, Maracaibo', activo: true, creado: Date.now() });
  DB._write('patrocinadores', Object.assign({
    pat1: X(1, 'HIDRA+ Sports Drink', 'principal', 'Deportes', 'hidra', '#1f6fe0', '2×1 en hidratación los fines de semana', 'Lleva dos bebidas y paga una, sábados y domingos.', 'un 2×1 por atleta cada día'),
    pat2: X(2, 'KINETIC Fisioterapia', 'oro', 'Salud', 'kinetic', '#0f857a', '10% en consulta y terapia', 'Descuento en valoración y sesiones de fisioterapia deportiva.', 'con cita previa'),
    pat3: X(3, 'La Parrilla del Once', 'plata', 'Comida', 'parrilla', '#b83b0b', 'Envío gratis los días de partido', 'Pide después del juego y te lo llevan sin costo.', 'pedidos del mismo día'),
    pat4: X(4, 'ANDINA Seguros', 'aliado', 'Seguros', 'andina', '#2f4a7a', '15% en el seguro del carro', 'Descuento al contratar o renovar la póliza.', '') }, DB._read('patrocinadores') || {}));
  DB._write('config/privado/patrocinios/pat1', { aporte: 300, contacto: 'Contacto de ejemplo', acuerdo: 'Logo en el uniforme' });
  DB._write('config/publico/patroDemo', true); DB._save();
};
/* Mediciones de ejemplo: ocho meses con casos distintos para ver cada situación. */
window.demoNutricion = function (DB, U) {
  'use strict';
  const K = window.CRECE, T = DB._read('atletas') || {}, N = {}, hoy = new Date();
  /* IMC al inicio y al final, estatura al inicio y al final (en puntajes Z) y si ya se midió este mes */
  const Z = { demo01: [.1, .3, .3, .3, 1], demo02: [.7, 1.3, .6, .65, 1], demo03: [1.9, 2.2, 1, 1, 1], demo04: [-1.5, -2.25, -.4, -.45, 1], demo05: [-.3, -.2, .1, .1, 1], demo06: [.4, .5, -.6, -.6, 0], demo07: [.1, -.1, -.3, 0, 1], demo08: [-.6, -.4, .3, .35, 0], demo09: [.9, .6, -.2, -.1, 1], demo10: [0, .2, .4, .45, 1], demo11: [-.8, -.7, -.3, -.3, 0], demo12: [.3, .2, .6, .65, 1], demo13: [0, .1, 0, 0, 1], demo14: [1.5, 1.2, -.5, -.4, 1], demo15: [.2, .2, .3, .3, -1], demo16: [-.4, -.4, 0, 0, -1] };
  Object.entries(Z).forEach(([id, [a, b, c, d, mes]]) => {
    const x = T[id]; if (!x) return; const s = K.sexoDe(x.genero); let u;
    for (let k = 7; k >= (mes === 1 ? 0 : 1); k--) {
      const f = new Date(hoy.getFullYear(), hoy.getMonth() - k, Math.min(hoy.getDate(), 10)), fecha = U.iso(f), m = Math.min(227.9, K.meses(x.fechaNacimiento, fecha)), p = (7 - k) / 7;
      const h = Math.round(K.valor('talla', s, m, c + (d - c) * p) * 10) / 10, w = Math.round(K.valor('imc', s, m, a + (b - a) * p) * (h / 100) ** 2 * 10) / 10;
      u = { peso: w, estatura: h, por: 'Profe Demo', creado: f.getTime() }; if (mes >= 0) (N[id] = N[id] || {})[fecha] = u;
    }
    DB._write('atletas/' + id + '/peso', u.peso); DB._write('atletas/' + id + '/estatura', u.estatura);
  });
  DB._write('nutricion', Object.assign(N, DB._read('nutricion') || {})); DB._write('config/publico/nutriDemo', true); DB._save();
};
