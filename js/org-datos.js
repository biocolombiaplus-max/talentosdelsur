/* ==========================================================================
   Organigrama del club: personas, cargos, funciones y perfil de la app.
   ========================================================================== */
(function (raiz, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else raiz.ORG = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const NIVELES = ['Dirección', 'Coordinación general', 'Coordinación deportiva', 'Administración y logística', 'Femenino y delegadas', 'Entrenadores', 'Salud, estudio y protección'];
  const fx = (rol, ...f) => ({ rol, f }), coord = (x) => fx('deportivo', ...x, 'Acompañar a los entrenadores de su línea y revisar sus planes', 'Revisar asistencia, tiempo de juego e informes de sus categorías');
  /* cargo → perfil de la app y funciones */
  const CARGOS = {
    'Presidente': fx('super', 'Representar legalmente a la fundación y firmar convenios', 'Aprobar presupuesto, nómina y gastos grandes', 'Revisar cada mes el informe de ingresos, gastos y atletas', 'Decidir quién entra a la plataforma y con qué perfil'),
    'CEO': fx('super', 'Dirigir la operación diaria y cumplir las metas del club', 'Seguir cobranza, patrocinadores y crecimiento de atletas', 'Coordinar las áreas deportiva y administrativa', 'Resolver lo que las coordinaciones no puedan cerrar'),
    'Coordinador General': fx('deportivo', 'Unir el trabajo de todas las coordinaciones', 'Revisar cada semana el cumplimiento de las sesiones', 'Aprobar torneos, calendario y cambios de categoría', 'Atender a entrenadores y delegadas'),
    'Coordinador de Planificación': fx('planificacion', 'Programar partidos, canchas y horarios', 'Armar los microciclos con el plan de entrenamiento', 'Evitar cruces de cancha entre categorías', 'Cuidar que cada sesión tenga foco y materiales'),
    'Coordinador de Liga Nacional': coord(['Dirigir las categorías que compiten en Liga Nacional', 'Cuidar inscripciones, carnets y reglamento']),
    'Coordinador de Formativa': coord(['Dirigir las categorías formativas', 'Cuidar que todos jueguen el tiempo mínimo del método']),
    'Coordinador de Estructura': coord(['Mantener el mismo método en todas las categorías', 'Organizar el paso de atletas entre líneas']),
    'Coordinador de Desarrollo': coord(['Dirigir la línea de desarrollo', 'Detectar atletas con proyección y hacerles seguimiento']),
    'Coordinadora de Administración': fx('admin', 'Aprobar y firmar las fichas de inscripción', 'Llevar cobranza, recibos, nómina y gastos', 'Emitir constancias, excusas y solvencias', 'Presentar las cuentas del mes a la dirección'),
    'Asistente Administrativo': fx('admin', 'Confirmar los pagos que reportan las familias', 'Cargar facturas y soportes de gastos', 'Enviar cobros y recordatorios', 'Mantener completas las fichas de los atletas'),
    'Coordinadora de Logística': fx('logistica', 'Llevar el inventario y registrar cada entrega de material', 'Hacer el conteo del mes y pedir lo que falte', 'Organizar transporte, hospedaje e hidratación de los viajes', 'Tener lista la cancha antes de cada partido'),
    'Coordinadora Femenino': coord(['Dirigir el fútbol femenino del club', 'Sumar más niñas y cuidar que se sientan seguras']),
    'Delegada General': fx('delegada', 'Guiar a las delegadas de cada categoría', 'Revisar la caja de cada equipo y sus informes a los padres', 'Coordinar reuniones de representantes', 'Ser el puente entre familias, entrenadores y administración'),
    'Delegada de equipo': fx('delegada', 'Difundir la convocatoria y llevar la asistencia', 'Apoyar la alineación, los cambios y las anotaciones del partido', 'Recoger el aporte, pagar a los árbitros y la hidratación', 'Rendir cuentas a los padres después de cada partido'),
    'Entrenador Principal': fx('entrenador', 'Preparar y dirigir las sesiones de su categoría', 'Pasar asistencia y evaluar cada sesión', 'Convocar, alinear y cuidar el tiempo de juego', 'Hacer el informe mensual de cada atleta', 'Retirar el material y devolverlo completo'),
    'Entrenador de Porteros': fx('entrenador', 'Planificar el trabajo específico de porteros', 'Acompañar a los porteros en los partidos', 'Informar su avance a cada entrenador'),
    'Responsable de Protección del Menor': fx('planificacion', 'Ser la persona a quien niños y familias pueden acudir', 'Revisar antecedentes y conducta del personal', 'Atender y escalar cualquier situación de riesgo', 'Dar una charla de trato seguro cada temporada'),
    'Responsable de Salud y Rendimiento': fx('entrenador', 'Llevar el peso, la talla y el estado nutricional', 'Seguir lesiones y el regreso al juego', 'Mantener los botiquines completos'),
    'Responsable de Estudio y Familia': fx('planificacion', 'Acompañar el rendimiento escolar de los atletas', 'Tramitar excusas con los colegios', 'Organizar charlas para representantes')
  };
  const INICIAL = [['Gustavo Fritz', 'Presidente', 0], ['Nestor Avila', 'CEO', 0], ['Yexson Jhon', 'Coordinador General', 1], ['Jorge Carrasquero', 'Coordinador de Planificación', 1], ['Endmer González', 'Coordinador de Liga Nacional', 1], ['Jerry Lozada', 'Coordinador de Formativa', 2], ['Douglas Lossada', 'Coordinador de Estructura', 2], ['Pedro Antunez', 'Coordinador de Desarrollo', 2], ['Marleni Méndez', 'Coordinadora de Administración', 3], ['Albanis Prieto', 'Asistente Administrativo', 3], ['Naybel Peña', 'Coordinadora de Logística', 3], ['Marieugenia Añez', 'Coordinadora Femenino', 4], ['Aura Llamarte', 'Delegada General', 4], ['Diovanny Ramírez', 'Entrenador Principal', 5], ['Darwin Sierra', 'Entrenador Principal', 5], ['Hector Arrieta', 'Entrenador Principal', 5], ['Guillermo González', 'Entrenador Principal', 5], ['Yonelkis Tudares', 'Entrenador Principal', 5]];
  /* Cargos habituales en academias grandes que el club aún no tiene */
  const SUGERIDOS = [['Responsable de Protección del Menor', 6], ['Responsable de Salud y Rendimiento', 6], ['Responsable de Estudio y Familia', 6]];
  const inicial = () => Object.fromEntries(INICIAL.map((x, i) => ['o' + String(i + 1).padStart(2, '0'), { nombre: x[0], cargo: x[1], nivel: x[2], orden: i + 1 }]));
  const de = p => CARGOS[p.cargo] || { rol: 'entrenador', f: [] };
  const rolDe = p => p.rol || de(p).rol, funcionesDe = p => p.funciones ? String(p.funciones).split('\n').map(x => x.trim()).filter(Boolean) : de(p).f;
  return { NIVELES, CARGOS, INICIAL, SUGERIDOS, inicial, rolDe, funcionesDe };
});
