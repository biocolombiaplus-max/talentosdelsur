/* ==========================================================================
   CONFIGURACIÓN DEL CLUB
   --------------------------------------------------------------------------
   Este es el único archivo que cambia de un club a otro (marca blanca):
   nombre, colores, categorías, perfiles económicos, precios y Firebase.
   Mientras FIREBASE esté vacío la app corre en MODO DEMO: los datos quedan
   solo en el navegador de quien la usa. Ver README.md.
   ========================================================================== */
window.CLUB_CONFIG = {
  FIREBASE: {
    // apiKey: "AIza...", authDomain: "...", databaseURL: "https://....firebaseio.com",
    // projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..."
  },

  ID: 'tds',                       // prefijo de almacenamiento local
  TEMPORADA: 2027,

  CLUB: {
    nombre: 'Fundación Deportiva Talentos del Sur',
    nombreCorto: 'Talentos del Sur',
    sigla: 'TDS',
    lema: 'Escuela de fútbol',
    ciudad: 'Zulia, Venezuela',
    fundacion: '2013',
    rif: 'J-40285833-7',
    afiliacion: 'Inscrita en el IND. Afiliada a la Asociación de Fútbol del Estado Zulia y a la FVF',
    email: 'talentosdelsurfc@gmail.com',
    telefonos: '0424 624 0987 / 0424 674 4620',
    redes: '@talentosdelsurfc',
    whatsappAdmin: '584244100590', // recibe las fichas; provisional: Néstor Avila
    director: 'Néstor Avila', cargoDirector: 'Director General',
    presidente: 'Gustavo Fritz',   // la cédula se escribe en Configuración (no va en el código)
    urlPublica: 'https://talentosdelsur.vercel.app/'
  },

  LOCALE: 'es-VE',
  INDICATIVO: '58',
  MONEDA: { simbolo: '$', codigo: 'USD', local: 'Bs.' },

  // ── Niveles de patrocinio, del más importante al menor ──
  NIVELES_PATROCINIO: [{ id: 'principal', nombre: 'Patrocinador principal' }, { id: 'oro', nombre: 'Patrocinador oro' }, { id: 'plata', nombre: 'Patrocinador plata' }, { id: 'aliado', nombre: 'Aliado del club' }],

  // ── Grupos de la escuela (ficha técnica: categoría actual) ──
  NIVELES: [
    { id: 'formativa',  nombre: 'Formativa',  desc: 'Iniciación deportiva' },
    { id: 'desarrollo', nombre: 'Desarrollo', desc: 'Categorías regulares' },
    { id: 'nacional',   nombre: 'Nacional',   desc: 'Competencia nacional' },
    { id: 'tercera',    nombre: 'Tercera División', desc: 'Categoría libre' }
  ],

  // ── Categorías por año de nacimiento: de 4 a 20 años, más la libre ──
  EDAD_MIN: 4, EDAD_MAX: 20,
  LIBRE: { id: 'libre', nombre: 'Tercera División', edadMin: 15 },
  EVOLUCION: { desde: 2011, hasta: 2016 },   // Evolución: del estatal a Paraguay

  TIPOS_TORNEO: [
    { id: 'desarrollo', nombre: 'Desarrollo', color: '#0f7031' },
    { id: 'evolucion',  nombre: 'Evolución',  color: '#c40a1a' },
    { id: 'nacional',   nombre: 'Nacional',   color: '#8a6d00' },
    { id: 'tercera',    nombre: 'Tercera División', color: '#3d342a' },
    { id: 'amistoso',   nombre: 'Copa / amistoso',  color: '#5d6b7a' }
  ],

  // ── Perfil económico del atleta: fracción que paga de cada concepto ──
  PERFILES: {
    regular:   { nombre: 'Regular',    paga: { inscripcion: 1, mensualidad: 1,   torneo: 1 }, color: '#4b5563', desc: 'Paga inscripción, mensualidad y torneos.' },
    media:     { nombre: 'Media beca', paga: { inscripcion: 1, mensualidad: 0.5, torneo: 1 }, color: '#8a6d00', desc: 'Paga inscripción, 50% de la mensualidad y torneos.' },
    exonerado: { nombre: 'Exonerado',  paga: { inscripcion: 0, mensualidad: 0,   torneo: 1 }, color: '#0f7031', desc: 'No paga inscripción ni mensualidad. Sí paga torneos.' },
    becado:    { nombre: 'Becado',     paga: { inscripcion: 0, mensualidad: 0,   torneo: 0 }, color: '#c40a1a', desc: 'No paga nada y además recibe ayuda del club.' }
  },

  // ── Valores en USD (se editan en Configuración) ──
  FINANZAS: { inscripcion: 0, mensualidad: 0, diaVence: 5, tasa: 0, solvenciaDesde: 365 },

  ENTRENADORES: [],                // se llenan con los usuarios de rol Entrenador
  SEDES: []                        // canchas; se editan en Configuración
};

/* Categorías derivadas de la temporada: 2014 → Sub-13 en 2027 */
(function (C) {
  const col = sub => sub <= 7 ? '#8a6d00' : sub <= 13 ? '#0f7031' : '#c40a1a';
  C.CATEGORIAS = [];
  for (let e = C.EDAD_MIN; e <= C.EDAD_MAX; e++) C.CATEGORIAS.push({ id: String(C.TEMPORADA - e), nombre: String(C.TEMPORADA - e), sub: 'Sub-' + e, color: col(e) });
  C.CATEGORIAS.push({ id: C.LIBRE.id, nombre: C.LIBRE.nombre, sub: 'Libre', color: '#3d342a' });
})(window.CLUB_CONFIG);
