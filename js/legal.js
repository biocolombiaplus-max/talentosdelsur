/* ==========================================================================
   Normas de entrenamiento, compromiso, cláusulas y texto del convenio.
   Las normas, la declaración y el convenio vienen de los documentos 2027 de
   la Fundación. Las demás cláusulas son una plantilla: las debe revisar el
   abogado del club (LOPNNA, Ley Orgánica de Deporte, Ley sobre Mensajes de
   Datos y Firmas Electrónicas).
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, CL = C.CFG.CLUB, T = C.CFG.TEMPORADA;

  const NORMAS = {
    vigencia: '01/01/' + T,
    alumnos: [
      'Asistir a todos los entrenamientos planificados semanalmente.',
      'Reportarse a la zona de registro antes de ingresar a cada entrenamiento, para el control de su asistencia. La asistencia se tendrá en cuenta para las convocatorias a los juegos oficiales.',
      'Llevar a todos los entrenamientos tacos y gomas, canilleras, medias largas y sus dos (2) uniformes de entrenamiento.',
      'En caso de no tener los uniformes de entrenamiento, asistir de uniforme negro en su totalidad. Nunca con uniformes de otras escuelas o clubes nacionales o internacionales.',
      'No llevar balones, pelotas u otros elementos que originen desorden en las zonas previas de ingreso o en el estacionamiento.',
      'Por medidas higiénicas, llevar su hidratación personal.',
      'No ingresar a la zona de registro con reloj, zarcillos, pulseras, cadenas, teléfonos celulares u otro dispositivo electrónico.',
      'Guardar los códigos de buena conducta y buen vestir en todo momento que representen a la institución.',
      'No asistir a los entrenamientos o juegos con zarcillos, ni con peinados o cortes de cabello con rayas, símbolos o pintura.'
    ],
    padres: [
      'Acompañar a los alumnos menores en todos los entrenamientos y durante todo el entrenamiento.',
      'Entregar y recibir a los alumnos menores en la zona de registro. Evitar que los niños transiten solos en el estacionamiento o jueguen en zonas no autorizadas que ponen en riesgo su salud.',
      'Asistir a las reuniones oficiales establecidas con la Administración, la Coordinación Deportiva o la Dirección General.',
      'No permanecer en las zonas de entrenamiento, tales como banca o caminería. Deben permanecer en las gradas o zonas aledañas.',
      'Los entrenadores y delegados no deben crear grupos paralelos a los grupos oficiales de WhatsApp.',
      'Los alumnos solo deben asistir a las actividades oficiales, como juegos amistosos, juegos oficiales y torneos autorizados por la institución.'
    ]
  };

  const COMPROMISO = 'Por medio de la presente, nos comprometemos a cumplir con las normas de presentación, disciplina y comportamiento dentro de las instalaciones y juegos de visitante; con los horarios de entrenamiento, juegos oficiales y amistosos; así como a cumplir con las obligaciones económicas adquiridas.';

  const CLAUSULAS = [
    { id: 'aceptaNormas', req: true, titulo: 'Compromiso y normas de entrenamiento', resumen: 'Leímos las normas y nos comprometemos a cumplirlas.', texto: COMPROMISO },
    { id: 'veracidad', req: true, titulo: 'Datos verdaderos y representación', resumen: 'Los datos son ciertos y soy el representante legal o el propio atleta mayor de edad.', texto: 'Declaro que los datos suministrados son veraces y que me comprometo a informar cualquier cambio. Si el atleta es menor de edad, declaro que ejerzo su representación legal y que autorizo su participación en los entrenamientos, juegos y torneos de la ' + CL.nombre + '.' },
    { id: 'salud', req: true, titulo: 'Salud y atención en caso de emergencia', resumen: 'Informé su estado de salud y autorizo los primeros auxilios.', texto: 'Declaro que informé las enfermedades, alergias y medicamentos del atleta y que está en condiciones de practicar fútbol, deporte de contacto que implica riesgos de lesión. Autorizo al club a prestar primeros auxilios, trasladar al atleta al centro de salud más cercano y comunicarse con el contacto de emergencia y con el seguro médico informado, compartiéndoles los datos necesarios para la atención. Esta autorización no libera al club de su deber de cuidado ni de responder por dolo o culpa.' },
    { id: 'datosPersonales', req: true, titulo: 'Uso de los datos personales', resumen: 'El club usará estos datos solo para la gestión deportiva y administrativa.', texto: 'Autorizo a la ' + CL.nombre + ' a guardar y usar los datos de este formulario, incluidos los de salud, únicamente para la gestión deportiva, administrativa y de seguridad del atleta, para el seguimiento mensual de su peso, estatura y estado nutricional, que solo ven la familia, la administración y el cuerpo técnico, para su inscripción ante la asociación, la federación y los organizadores de torneos, para enviarme avisos y recordatorios de pago por correo y WhatsApp, y para felicitar a la familia en sus cumpleaños. Puedo pedir la consulta, corrección o eliminación de los datos a la administración del club, conforme a los artículos 28 y 60 de la Constitución.' },
    { id: 'usoImagen', req: false, titulo: 'Fotos y videos', resumen: 'Autorizo que el atleta aparezca en fotos y videos del club.', texto: 'Autorizo de forma gratuita la publicación de fotos y videos del atleta tomados en actividades del club, en sus redes sociales y piezas informativas, siempre con respeto a su honor, reputación e imagen (artículo 65 de la LOPNNA). Puedo retirar esta autorización en cualquier momento.' }
  ];

  /* Convenio de jugador aficionado. pct: 100 (exonerado) o 50 (media beca) */
  const CONVENIO = pct => [
    ['El (la) jugador(a) actuará como futbolista aficionado exclusivamente para el Club desde el 01/01/' + T + ' hasta el 31/12/' + T + ' en los entrenamientos, eventos, competencias y juegos nacionales e internacionales.'],
    ['El Club, por la prestación de este servicio, reconocerá al jugador la exoneración del ' + (pct === 50 ? 'CINCUENTA POR CIENTO (50%)' : 'CIEN POR CIENTO (100%)') + ' DEL PAGO de las mensualidades administrativas en la Academia de Formación.'],
    ['El jugador está obligado a cumplir todo lo establecido en el reglamento interno del Club y declara conocer amplia y suficientemente el Estatuto y los Reglamentos de la Federación Venezolana de Fútbol, de la F.I.F.A. y las disposiciones del Reglamento Nacional Antidrogas.'],
    ['El jugador queda obligado a concurrir a las convocatorias que haga el Seleccionador Nacional y Estadal para participar en encuentros oficiales o amistosos que la Federación Venezolana de Fútbol programe, sometiéndose a las condiciones que los reglamentos establezcan, de acuerdo con lo dispuesto en la Ley del Deporte y su Reglamento N.° 1.'],
    ['El jugador declara que el presente convenio no le otorga derecho sobre contratos que el Club y la Federación Venezolana de Fútbol suscriban con empresas de televisión, radio, cine o publicidad para la transmisión o difusión de la imagen del equipo o de la Selección Regional o Nacional, tanto en los encuentros que se realicen en Venezuela como en el extranjero, oficiales o amistosos.'],
    ['El Club y el jugador quedan comprometidos a someter sus diferencias en cuanto a la interpretación del presente Convenio a las decisiones de la Cámara de Resolución de Disputas, renunciando a concurrir al fuero laboral sin previa autorización de la F.V.F.']
  ].map(x => x[0]);

  C.LEGAL = { NORMAS, COMPROMISO, CLAUSULAS, CONVENIO };
})();
