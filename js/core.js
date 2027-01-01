/* ==========================================================================
   Núcleo: datos, autenticación, roles, cuentas y utilidades
   ========================================================================== */
(function () {
  'use strict';
  const CFG = window.CLUB_CONFIG;
  const HAS_FB = !!(CFG.FIREBASE && CFG.FIREBASE.apiKey && CFG.FIREBASE.databaseURL);
  const PREVIEW = /claude/i.test(location.hostname) || window.self !== window.top;   // vista previa: sin descargas ni ventanas nuevas
  const FB_VER = '10.12.2';

  /* ─────────────────────────── Utilidades ─────────────────────────── */
  const U = {
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => Array.from(r.querySelectorAll(s)),
    esc(v) {
      return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    uid(prefix = '') {
      return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },
    money(n) {
      const v = Number(n) || 0;
      const d = Math.abs(v % 1) > 0.004 ? 2 : 0;
      return CFG.MONEDA.simbolo + ' ' + v.toLocaleString(CFG.LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
    },
    num(n) { return (Number(n) || 0).toLocaleString(CFG.LOCALE); },
    iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    today() { return U.iso(new Date()); },
    ym(d) { d = d ? new Date(d) : new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); },
    MESES: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    DIAS: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    parseDate(s) { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); },
    fdate(s, opts) {
      const d = U.parseDate(s); if (!d || isNaN(d)) return '—';
      if (opts === 'short') return d.getDate() + ' ' + U.MESES[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear();
      if (opts === 'dm') return d.getDate() + ' ' + U.MESES[d.getMonth()].slice(0, 3);
      if (opts === 'long') return U.DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + U.MESES[d.getMonth()].toLowerCase() + ' de ' + d.getFullYear();
      return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
    },
    fdatetime(ts) {
      if (!ts) return '—'; const d = new Date(ts);
      return d.toLocaleDateString(CFG.LOCALE, { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString(CFG.LOCALE, { hour: '2-digit', minute: '2-digit' });
    },
    age(birth) {
      const b = U.parseDate(birth); if (!b) return null;
      const n = new Date(); let a = n.getFullYear() - b.getFullYear();
      const m = n.getMonth() - b.getMonth(); if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--;
      return a;
    },
    initials(name) { return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(); },
    title(s) { return String(s || '').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()); },
    onlyDigits(s) { return String(s || '').replace(/\D/g, ''); },
    /* 0424 123 4567 → 584241234567 */
    tel(phone) {
      let p = U.onlyDigits(phone); if (String(phone || '').trim()[0] === '+') return p.replace(/^54(?=\d{10}$)/, '549'); if (p.startsWith('00')) p = p.slice(2); // WhatsApp exige el 9 en celulares de Argentina
      if (p.length === 11 && p[0] === '0') p = CFG.INDICATIVO + p.slice(1);
      else if (p.length === 10 && p[0] === '4') p = CFG.INDICATIVO + p;
      return p;
    },
    waLink(phone, text) { return 'https://wa.me/' + U.tel(phone) + '?text=' + encodeURIComponent(text || ''); },
    wa(phone, text) { if (PREVIEW) return UI.toast('En esta vista previa no se abre WhatsApp. En la versión publicada sí.', 'warn', 5000); window.open(U.waLink(phone, text), '_blank', 'noopener'); },
    ymLabel(k) { const [y, m] = k.split('-'); return U.MESES[+m - 1] + ' ' + y; },
    r2(n) { return Math.round((+n || 0) * 100) / 100; },
    saveBlob(b, name) { if (PREVIEW) return UI.toast('En esta vista previa no se descargan archivos. En la versión publicada sí.', 'warn', 5000); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); },
    debounce(fn, ms = 250) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; },
    list(obj) { return Object.entries(obj || {}).map(([id, v]) => Object.assign({ id }, v)); },
    fullName(s) { return [s.nombres, s.apellidos].filter(Boolean).join(' ').trim(); },
    /* Comprime una imagen a dataURL (para fotos y logos) */
    compressImage(file, max = 360, type = 'image/jpeg', quality = 0.82) {
      return new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onerror = rej;
        fr.onload = () => {
          const img = new Image();
          img.onerror = rej;
          img.onload = () => {
            const r = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
            const x = c.getContext('2d');
            if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
            x.drawImage(img, 0, 0, c.width, c.height);
            res(c.toDataURL(type, quality));
          };
          img.src = fr.result;
        };
        fr.readAsDataURL(file);
      });
    },
    loadImage(src) {
      return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
    },
    async imageToDataURL(src) {
      const img = await U.loadImage(src);
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png');
    },
    downloadText(name, text, mime = 'text/csv;charset=utf-8') {
      if (PREVIEW) return U.saveBlob();
      const blob = new Blob(['﻿' + text], { type: mime });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    },
    toCSV(rows, cols) {
      const q = v => { v = v == null ? '' : String(v); return /[";\n,]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      return [cols.map(c => q(c.label)).join(';')].concat(rows.map(r => cols.map(c => q(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(';'))).join('\n');
    },
    loadScript(src) {
      return new Promise((res, rej) => {
        if (document.querySelector('script[src="' + src + '"]')) return res();
        const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src));
        document.head.appendChild(s);
      });
    }
  };

  /* ───────────────────────── Catálogos ───────────────────────── */
  const CAT = {
    POSICIONES: ['Portero', 'Defensa central', 'Lateral derecho', 'Lateral izquierdo', 'Mediocentro defensivo', 'Mediocentro', 'Mediapunta', 'Extremo derecho', 'Extremo izquierdo', 'Delantero centro', 'Segundo delantero'],
    LINEAS: { 'Portero': 'POR', 'Defensa central': 'DEF', 'Lateral derecho': 'DEF', 'Lateral izquierdo': 'DEF', 'Mediocentro defensivo': 'MED', 'Mediocentro': 'MED', 'Mediapunta': 'MED', 'Extremo derecho': 'DEL', 'Extremo izquierdo': 'DEL', 'Delantero centro': 'DEL', 'Segundo delantero': 'DEL' },
    TIPOS_DOC: [['V', 'V · Venezolano'], ['E', 'E · Extranjero'], ['CE', 'Cédula escolar'], ['P', 'Pasaporte'], ['SC', 'Aún no tiene cédula']],
    MUNICIPIOS: ['Maracaibo', 'San Francisco', 'Almirante Padilla', 'Baralt', 'Cabimas', 'Catatumbo', 'Colón', 'Francisco Javier Pulgar', 'Guajira', 'Jesús Enrique Lossada', 'Jesús María Semprún', 'La Cañada de Urdaneta', 'Lagunillas', 'Machiques de Perijá', 'Mara', 'Miranda', 'Rosario de Perijá', 'Santa Rita', 'Simón Bolívar', 'Sucre', 'Valmore Rodríguez', 'Otro estado'],
    SANGRE: ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'No sé'],
    TALLAS: ['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL', 'XXL'],
    PAGO: ['Efectivo', 'Zelle', 'Pago móvil', 'Punto de venta'],
    PAGO_BS: ['Pago móvil', 'Punto de venta'],
    CANAL: ['Llamada', 'WhatsApp', 'Llamada y WhatsApp'],
    PARENTESCO: ['Madre', 'Padre', 'Abuelo(a)', 'Tío(a)', 'Hermano(a)', 'Tutor legal', 'Otro'],
    DIAS: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
    CARGOS: [['deuda', 'Deuda anterior'], ['inscripcion', 'Inscripción'], ['mensualidad', 'Mensualidad'], ['torneo', 'Torneo'], ['uniforme', 'Uniforme / dotación'], ['otro', 'Otro']],
    CONCEPTOS_INGRESO: ['Patrocinio', 'Donación', 'Evento / rifa', 'Venta de uniformes', 'Otro ingreso'],
    CONCEPTOS_EGRESO: ['Alquiler de cancha', 'Arbitraje', 'Inscripción a torneo', 'Nómina / entrenadores', 'Uniformes / dotación', 'Balones e implementos', 'Hidratación', 'Transporte / viajes', 'Ayuda a becados', 'Gastos médicos', 'Gastos administrativos', 'Otro egreso'],
    TIPOS_PARTIDO: ['Torneo', 'Amistoso', 'Interno']
  };

  /* ───────────────────────── Roles y permisos ───────────────────────── */
  const ROLES = {
    super:         { nombre: 'Superusuario',                color: '#c40a1a', desc: 'Control total: usuarios, permisos, configuración y todos los módulos.' },
    admin:         { nombre: 'Administrador',               color: '#0f7031', desc: 'Atletas, inscripciones, deudas, pagos, torneos, documentos y configuración.' },
    deportivo:     { nombre: 'Coordinador deportivo',       color: '#8a6d00', desc: 'Asistencias, plantillas, torneos, partidos y estadísticas. No ve nada administrativo.' },
    planificacion: { nombre: 'Coordinador de planificación', color: '#5b4bb5', desc: 'Programa partidos y entrenamientos. No ve nada administrativo.' },
    entrenador:    { nombre: 'Entrenador',                  color: '#1d6fa8', desc: 'Sus sesiones, asistencia, convocatorias y planilla del partido.' },
    logistica:     { nombre: 'Logística',                   color: '#a0490b', desc: 'Inventario, viajes y gastos de los equipos. No ve fichas, mensualidades ni datos médicos.' },
    delegada:      { nombre: 'Delegada de equipo',          color: '#a3195b', desc: 'Apoya a un grupo: convoca, pasa asistencia, lleva la planilla del partido y la caja del equipo, y rinde cuentas a los padres. No ve fichas ni mensualidades de otros.' },
    representante: { nombre: 'Representante',               color: '#1f4631', desc: 'Padre, madre o tutor: ficha, agenda y estado de cuenta de sus hijos.' }
  };
  // 'e' = editar, 'v' = ver, ausente = sin acceso
  const PERMS = {
    super:         { grupo: 'e', inventario: 'e', organigrama: 'e', plan: 'e', nomina: 'e', gastos: 'e', nutricion: 'e', dashboard: 'e', atletas: 'e', cobranza: 'e', documentos: 'e', torneos: 'e', partidos: 'e', entrenamientos: 'e', asistencia: 'e', envivo: 'e', estadisticas: 'e', usuarios: 'e', config: 'e', patrocinadores: 'e', convocar: 'e', informes: 'e', cartas: 'e', perfil: 'v' },
    admin:         { grupo: 'e', inventario: 'e', organigrama: 'e', plan: 'v', nomina: 'e', gastos: 'e', nutricion: 'e', dashboard: 'e', atletas: 'e', cobranza: 'e', documentos: 'e', torneos: 'e', partidos: 'v', entrenamientos: 'v', estadisticas: 'v', config: 'e', patrocinadores: 'e', informes: 'e', cartas: 'e', perfil: 'v' },
    deportivo:     { grupo: 'v', inventario: 'e', organigrama: 'v', plan: 'e', nutricion: 'e', dashboard: 'v', atletas: 'v', torneos: 'e', partidos: 'e', entrenamientos: 'e', asistencia: 'e', envivo: 'e', estadisticas: 'e', patrocinadores: 'v', convocar: 'e', informes: 'e', perfil: 'v' },
    planificacion: { inventario: 'e', organigrama: 'v', plan: 'e', dashboard: 'v', partidos: 'e', entrenamientos: 'e', patrocinadores: 'v', perfil: 'v' },
    entrenador:    { grupo: 'v', inventario: 'v', organigrama: 'v', plan: 'e', nutricion: 'e', dashboard: 'v', atletas: 'v', torneos: 'v', partidos: 'v', entrenamientos: 'e', asistencia: 'e', envivo: 'e', estadisticas: 'v', patrocinadores: 'v', convocar: 'e', informes: 'e', perfil: 'v' },
    logistica:     { grupo: 'e', inventario: 'e', organigrama: 'v', dashboard: 'v', partidos: 'v', entrenamientos: 'v', patrocinadores: 'v', perfil: 'v' },
    representante: { organigrama: 'v', nutricion: 'v', inicio: 'v', cuenta: 'v', partidos: 'v', entrenamientos: 'v', patrocinadores: 'v', informes: 'v', cartas: 'v', perfil: 'v' },
    delegada:      { grupo: 'e', asistencia: 'e', envivo: 'e', organigrama: 'v', nutricion: 'v', inicio: 'v', cuenta: 'v', partidos: 'v', entrenamientos: 'v', patrocinadores: 'v', convocar: 'e', informes: 'v', cartas: 'v', perfil: 'v' }
  };
  const can = (rol, mod, level = 'v') => {
    const p = (PERMS[rol] || {})[mod]; if (!p) return false;
    return level === 'v' ? true : p === 'e';
  };

  /* ───────────────────────── Capa de datos ───────────────────────── */
  // API común: get, set, update, push, remove, on(path, cb) → unsubscribe
  const LS_KEY = CFG.ID + '_demo_db_v1';
  const LocalDB = {
    _tree: null, _subs: [],
    _load() { if (!this._tree) { try { this._tree = JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { this._tree = {}; } } return this._tree; },
    _save() { localStorage.setItem(LS_KEY, JSON.stringify(this._tree)); },
    _parts(p) { return String(p || '').split('/').filter(Boolean); },
    _read(p) { let n = this._load(); for (const k of this._parts(p)) { if (n == null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; },
    _write(p, v) {
      const ks = this._parts(p); let n = this._load();
      if (!ks.length) { this._tree = v || {}; return; }
      for (let i = 0; i < ks.length - 1; i++) { if (n[ks[i]] == null || typeof n[ks[i]] !== 'object') n[ks[i]] = {}; n = n[ks[i]]; }
      const last = ks[ks.length - 1];
      if (v === null || v === undefined) delete n[last]; else n[last] = JSON.parse(JSON.stringify(v));
    },
    _emit(p) {
      const path = this._parts(p).join('/');
      this._subs.forEach(s => { if (path.startsWith(s.path) || s.path.startsWith(path)) { try { s.cb(this._read(s.path)); } catch (e) { console.error(e); } } });
    },
    async get(p) { return JSON.parse(JSON.stringify(this._read(p))); },
    async set(p, v) { this._write(p, v); this._save(); this._emit(p); },
    async update(p, obj) { for (const [k, v] of Object.entries(obj)) this._write(this._parts(p).concat(this._parts(k)).join('/'), v); this._save(); this._emit(p); },
    async push(p, v) { const k = U.uid('-'); await this.set(p + '/' + k, v); return k; },
    async remove(p) { await this.set(p, null); },
    /* Escribe varias rutas a la vez; falla si `llave` ya existe */
    async createMulti(rutas, llave) { if (this._read(llave) != null) { const e = new Error('EXISTS'); e.code = 'EXISTS'; throw e; } await this.update('', rutas); },
    async next(p, from) { const n = (+this._read(p) || from || 0) + 1; await this.set(p, n); return n; },
    async create(p, v) { if (this._read(p) != null) { const e = new Error('EXISTS'); e.code = 'EXISTS'; throw e; } await this.set(p, v); },
    on(p, cb) {
      const s = { path: this._parts(p).join('/'), cb }; this._subs.push(s);
      setTimeout(() => cb(JSON.parse(JSON.stringify(this._read(p)))), 0);
      return () => { this._subs = this._subs.filter(x => x !== s); };
    }
  };
  window.addEventListener('storage', e => { if (e.key === LS_KEY) { LocalDB._tree = null; LocalDB._emit(''); } });

  const FireDB = {
    db: null,
    ref(p) { return this.db.ref(p || '/'); },
    async get(p) { const s = await this.ref(p).get(); return s.val(); },
    set(p, v) { return this.ref(p).set(v); },
    update(p, o) { return this.ref(p).update(o); },
    async push(p, v) { const r = this.ref(p).push(); await r.set(v); return r.key; },
    remove(p) { return this.ref(p).remove(); },
    createMulti(rutas) { return this.ref('').update(rutas).catch(e => { if (/permission/i.test(e.code || e.message)) { const er = new Error('EXISTS'); er.code = 'EXISTS'; throw er; } throw e; }); },
    /* Consecutivo sin repetidos aunque dos personas emitan a la vez */
    async next(p, from) { const r = await this.ref(p).transaction(v => (+v || from || 0) + 1); return r.snapshot.val(); },
    async create(p, v) {
      try { await this.ref(p).set(v); }
      catch (e) { if (/permission/i.test(e.code || e.message)) { const er = new Error('EXISTS'); er.code = 'EXISTS'; throw er; } throw e; }
    },
    on(p, cb, onErr) {
      const r = this.ref(p); const h = s => cb(s.val());
      r.on('value', h, err => { console.warn('Lectura denegada', p, err && err.message); if (onErr) onErr(err); else cb(null); });
      return () => r.off('value', h);
    }
  };

  /* ───────────────────────── Autenticación ───────────────────────── */
  const DEMO_USERS = [
    { email: 'super@demo.club', nombre: 'Super Usuario', rol: 'super' },
    { email: 'admin@demo.club', nombre: 'Administración', rol: 'admin' },
    { email: 'deportivo@demo.club', nombre: 'Coordinación Deportiva', rol: 'deportivo' },
    { email: 'planificacion@demo.club', nombre: 'Coordinación de Planificación', rol: 'planificacion' },
    { email: 'entrenador@demo.club', nombre: 'Profe Demo', rol: 'entrenador' },
    { email: 'representante@demo.club', nombre: 'Mariela Demo', rol: 'representante' },
    { email: 'logistica@demo.club', nombre: 'Logística Demo', rol: 'logistica' },
    { email: 'delegada@demo.club', nombre: 'Delegada Demo', rol: 'delegada' }
  ];
  const DEMO_PASS = 'talentos2027';

  const LocalAuth = {
    _cbs: [], user: null,
    _users() { try { return JSON.parse(localStorage.getItem(CFG.ID + '_demo_auth')) || {}; } catch (e) { return {}; } },
    _saveUsers(u) { localStorage.setItem(CFG.ID + '_demo_auth', JSON.stringify(u)); },
    init() {
      const s = sessionStorage.getItem(CFG.ID + '_demo_session') || localStorage.getItem(CFG.ID + '_demo_session');
      const users = this._users();
      this.user = s && users[s] ? { uid: users[s].uid, email: s } : null;
      setTimeout(() => this._cbs.forEach(cb => cb(this.user)), 0);
    },
    onChange(cb) { this._cbs.push(cb); },
    async login(email, pass) {
      email = String(email).trim().toLowerCase(); const u = this._users()[email];
      if (!u || u.pass !== pass) { const e = new Error('Correo o contraseña incorrectos'); e.code = 'auth/invalid-credential'; throw e; }
      localStorage.setItem(CFG.ID + '_demo_session', email);
      this.user = { uid: u.uid, email }; this._cbs.forEach(cb => cb(this.user));
    },
    async logout() { localStorage.removeItem(CFG.ID + '_demo_session'); this.user = null; this._cbs.forEach(cb => cb(null)); },
    async createUser(email, pass) {
      email = String(email).trim().toLowerCase(); const us = this._users();
      if (us[email]) { const e = new Error('Ese correo ya tiene usuario'); e.code = 'auth/email-already-in-use'; throw e; }
      const uid = U.uid('u'); us[email] = { uid, pass }; this._saveUsers(us); return uid;
    },
    async resetPassword(email) { return true; },
    async changePassword(newPass) { const us = this._users(); if (this.user) { us[this.user.email].pass = newPass; this._saveUsers(us); } }
  };

  const FireAuth = {
    _cbs: [], user: null, auth: null, _secondary: null,
    init() {
      this.auth = firebase.auth();
      this.auth.onAuthStateChanged(u => { this.user = u ? { uid: u.uid, email: u.email } : null; this._cbs.forEach(cb => cb(this.user)); });
    },
    onChange(cb) { this._cbs.push(cb); },
    login(email, pass) { return this.auth.signInWithEmailAndPassword(String(email).trim(), pass); },
    logout() { return this.auth.signOut(); },
    async createUser(email, pass) {
      // App secundaria: crea el usuario sin cerrar la sesión del administrador
      if (!this._secondary) this._secondary = firebase.initializeApp(CFG.FIREBASE, 'secundaria');
      const cred = await this._secondary.auth().createUserWithEmailAndPassword(String(email).trim(), pass);
      const uid = cred.user.uid; await this._secondary.auth().signOut(); return uid;
    },
    async createSelf(email, pass) { const c = await this.auth.createUserWithEmailAndPassword(String(email).trim(), pass); return c.user.uid; },
    resetPassword(email) { return this.auth.sendPasswordResetEmail(String(email).trim()); },
    changePassword(p) { return this.auth.currentUser.updatePassword(p); }
  };

  /* ───────────────────────── Inicialización ───────────────────────── */
  let ready;
  function init() {
    if (ready) return ready;
    ready = (async () => {
      if (HAS_FB) {
        const base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
        await U.loadScript(base + 'firebase-app-compat.js');
        await Promise.all([U.loadScript(base + 'firebase-auth-compat.js'), U.loadScript(base + 'firebase-database-compat.js')]);
        if (!firebase.apps.length) firebase.initializeApp(CFG.FIREBASE);
        FireDB.db = firebase.database();
        FireAuth.init();
        C.db = FireDB; C.auth = FireAuth;
      } else {
        if (window.seedDemo && !LocalDB._read('config/publico/seeded')) window.seedDemo(C, LocalDB, LocalAuth);
        if (window.demoPatrocinadores && !LocalDB._read('config/publico/patroDemo')) window.demoPatrocinadores(LocalDB);
        if (window.demoNutricion && window.CRECE && !LocalDB._read('config/publico/nutriDemo')) window.demoNutricion(LocalDB, U);
        if (window.demoAdmin && window.NOMINA && !LocalDB._read('config/publico/adminDemo')) window.demoAdmin(LocalDB, U, LocalAuth, C);
        if (window.demoInformes && !LocalDB._read('config/publico/informeDemo')) window.demoInformes(LocalDB, U, C);
        if (window.demoAdmin && !LocalDB._read('config/publico/bonoDemo')) { if (!LocalDB._read('nomina/conceptos')) LocalDB._write('nomina/conceptos', { cd1: { t: 'Transporte', clase: 'bono', forma: 'fijo', valor: 10, cuando: 'cada', para: 'todos', salarial: false, prorratea: true, pausado: false, orden: 1 }, cd2: { t: 'Partido dirigido', clase: 'bono', forma: 'unidad', valor: 5, unidad: 'partido', cuando: 'cada', para: 'cargos', cargos: ['Entrenador', 'Entrenador de porteros'], salarial: true, prorratea: false, pausado: false, orden: 2 }, cd3: { t: 'Seguro médico', clase: 'descuento', forma: 'fijo', valor: 8, cuando: 'q2', para: 'personas', personas: ['e4', 'e6'], salarial: false, prorratea: false, pausado: false, orden: 3 } }); LocalDB._write('config/publico/bonoDemo', true); LocalDB._save(); }
        if (window.demoPlan && window.PLAN && !LocalDB._read('config/publico/planDemo')) window.demoPlan(LocalDB, U, C);
        if (window.demoGrupo && !LocalDB._read('config/publico/grupoDemo')) window.demoGrupo(LocalDB, U, C, LocalAuth);
        if (window.demoCartas && !LocalDB._read('config/publico/cartaDemo')) window.demoCartas(LocalDB, U, C);
        LocalAuth.init();
        C.db = LocalDB; C.auth = LocalAuth;
      }
      return C;
    })();
    return ready;
  }

  /* ───────────────────────── UI compartida ───────────────────────── */
  const UI = {
    toast(msg, type = 'ok', ms = 3200) {
      let wrap = U.$('#toasts');
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toasts'; document.body.appendChild(wrap); }
      const t = document.createElement('div'); t.className = 'toast toast-' + type; t.innerHTML = U.esc(msg);
      wrap.appendChild(t); requestAnimationFrame(() => t.classList.add('in'));
      setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms);
    },
    _n: 0, _abiertas: [],
    cerrarTodo() { UI._abiertas.slice().forEach(v => v.close()); },
    // Mensaje claro para cualquier falla al guardar o leer
    fallo(e) {
      const t = ((e && (e.code || '')) + ' ' + ((e && e.message) || '')).toLowerCase();
      if (/permission/.test(t)) return 'Tu perfil no tiene permiso para hacer este cambio.';
      if (/quota/.test(t)) return 'El teléfono no tiene espacio para guardar. Libera espacio e inténtalo de nuevo.';
      if (/network|fetch|timeout|disconnect|unavailable/.test(t)) return 'No hay buena conexión. Inténtalo de nuevo.';
      return e && e.message && !e.code && e.constructor === Error ? e.message : 'No se pudo completar. Inténtalo de nuevo.';
    },
    modal({ title, body, actions = [], size = '', onOpen }) {
      const ov = document.createElement('div'); ov.className = 'modal-ov';
      ov.innerHTML = '<div class="modal ' + size + '" role="dialog" aria-modal="true"><div class="modal-hd"><h3>' + U.esc(title || '') + '</h3><button class="icon-btn modal-x" aria-label="Cerrar">✕</button></div><div class="modal-bd"></div><div class="modal-ft"></div></div>';
      const bd = U.$('.modal-bd', ov); if (typeof body === 'string') bd.innerHTML = body; else if (body) bd.appendChild(body);
      const ft = U.$('.modal-ft', ov);
      const id = ++UI._n; let sucio = false;
      const close = () => {
        if (!UI._abiertas.includes(reg)) return; UI._abiertas = UI._abiertas.filter(x => x !== reg);
        ov.classList.remove('in'); setTimeout(() => ov.remove(), 200); document.removeEventListener('keydown', onKey);
        setTimeout(limpiar, 60);
      };
      const reg = { id, close }; UI._abiertas.push(reg);
      // Con datos escritos, un toque fuera de la ventana no los borra
      const salir = () => { if (!sucio) return close(); const m = U.$('.modal', ov); m.classList.remove('ojo'); void m.offsetWidth; m.classList.add('ojo'); UI.toast('Hay datos sin guardar. Usa la ✕ si quieres salir.', 'warn'); };
      const onKey = e => { if (e.key === 'Escape' && UI._abiertas[UI._abiertas.length - 1] === reg) salir(); };
      bd.addEventListener('input', e => { if (e.target.name) sucio = true; });
      actions.forEach(a => {
        const b = document.createElement('button'); b.className = 'btn ' + (a.cls || 'btn-ghost'); b.textContent = a.label;
        b.onclick = async () => {
          if (!a.onClick) return close();
          if (HAS_FB && !navigator.onLine && /primary|danger/.test(a.cls || '')) return UI.toast('Sin conexión. Espera a que vuelva para guardar.', 'warn', 5000);
          b.disabled = true; b.classList.add('carga'); const lento = setTimeout(() => UI.toast('La conexión está lenta. Sigue guardando, no cierres.', 'warn', 6000), 9000);
          try { const r = await a.onClick(ov, close); if (r !== false) close(); } catch (e) { console.error(e); UI.toast(UI.fallo(e), 'err', 5000); }
          clearTimeout(lento); b.disabled = false; b.classList.remove('carga');
        };
        ft.appendChild(b);
      });
      if (!actions.length) ft.remove();
      U.$('.modal-x', ov).onclick = close;
      ov.addEventListener('mousedown', e => { if (e.target === ov) salir(); });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('in'));
      history.pushState({ ventana: id }, '');
      if (onOpen) onOpen(ov, close);
      return { el: ov, close };
    },
    confirm(msg, { title = 'Confirmar', ok = 'Confirmar', danger = false } = {}) {
      return new Promise(res => {
        UI.modal({ title, body: '<p class="muted" style="line-height:1.6">' + U.esc(msg) + '</p>', size: 'sm',
          actions: [{ label: 'Cancelar', onClick: () => res(false) }, { label: ok, cls: danger ? 'btn-danger' : 'btn-primary', onClick: () => res(true) }] });
      });
    },
    // Construye formularios a partir de una definición de campos
    formHTML(fields, data = {}) {
      return '<div class="form-grid">' + fields.map(f => {
        const v = data[f.k] != null ? data[f.k] : (f.def != null ? f.def : '');
        const req = f.req ? ' required' : '';
        const span = f.full ? ' full' : '';
        let input;
        if (f.t === 'select') input = '<select name="' + f.k + '"' + req + '>' + (f.ph !== false ? '<option value="">' + U.esc(f.ph || 'Seleccione…') + '</option>' : '') + f.opts.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return '<option value="' + U.esc(val) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + U.esc(lab) + '</option>'; }).join('') + '</select>';
        else if (f.t === 'tel') input = UI.telHTML(f.k, v, f.req);
        else if (f.t === 'textarea') input = '<textarea name="' + f.k + '" rows="' + (f.rows || 3) + '" placeholder="' + U.esc(f.ph || '') + '"' + req + '>' + U.esc(v) + '</textarea>';
        else if (f.t === 'check') input = '<label class="check"><input type="checkbox" name="' + f.k + '"' + (v ? ' checked' : '') + '><span>' + U.esc(f.text || f.l) + '</span></label>';
        else input = '<input type="' + (f.t || 'text') + '" name="' + f.k + '" value="' + U.esc(v) + '" placeholder="' + U.esc(f.ph || '') + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.max != null ? ' max="' + f.max + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + (f.im ? ' inputmode="' + f.im + '"' : '') + req + '>';
        return '<div class="field' + span + '">' + (f.t === 'check' ? '' : '<label>' + U.esc(f.l) + (f.req ? ' <b class="req">*</b>' : '') + '</label>') + input + (f.help ? '<small>' + U.esc(f.help) + '</small>' : '') + '</div>';
      }).join('') + '</div>';
    },
    readForm(root) {
      const o = {};
      U.$$('input,select,textarea', root).forEach(el => {
        if (!el.name) return;
        if (el.type === 'checkbox') o[el.name] = el.checked;
        else if (el.closest('.tel')) o[el.name] = UI.telGet(el);
        else if (el.type === 'number') o[el.name] = el.value === '' ? '' : Number(el.value);
        else o[el.name] = el.value.trim();
      });
      return o;
    },
    validate(root) {
      const bad = U.$$('[required]', root).filter(el => el.type === 'checkbox' ? !el.checked : !String(el.value).trim());
      U.$$('.invalid', root).forEach(e => e.classList.remove('invalid'));
      bad.forEach(el => (el.closest('.field') || el).classList.add('invalid'));
      if (bad.length) { bad[0].focus(); UI.toast('Complete los campos obligatorios', 'warn'); return false; }
      const tel = U.$$('.tel input', root).find(el => UI.telError(el)); if (tel) { tel.closest('.field').classList.add('invalid'); tel.focus(); UI.toast(UI.telError(tel), 'warn', 5000); return false; }
      return true;
    }
  };

  /* ───────────────────────── Categorías ───────────────────────── */
  const catById = id => (CFG.CATEGORIAS || []).find(c => c.id === String(id)) || null;
  const catLabel = id => { const c = catById(id); return c ? (c.id === CFG.LIBRE.id ? c.nombre : c.nombre + ' · ' + c.sub) : '—'; };
  /* Año de nacimiento → categoría. Fuera de rango: '' (muy pequeño) o libre (mayor de la edad máxima) */
  const catPorNacimiento = f => { const y = +String(f || '').slice(0, 4); if (!y) return ''; const e = CFG.TEMPORADA - y; return e > CFG.EDAD_MAX ? CFG.LIBRE.id : e < CFG.EDAD_MIN ? '' : String(y); };
  const puedeEvolucion = f => { const y = +String(f || '').slice(0, 4); return y >= CFG.EVOLUCION.desde && y <= CFG.EVOLUCION.hasta; };

  /* La cuenta se calcula en calculo.js, el mismo archivo que usa el envío automático */
  const estadoCuenta = cta => window.CALCULO.estadoCuenta(cta, U.today());

  /* El botón atrás del teléfono cierra la ventana abierta en vez de salir de la pantalla.
     Cada ventana agrega una entrada al historial. Al cerrarse, limpiar() quita las que sobran
     de una en una: nunca pide otro retroceso mientras hay uno en curso. */
  let volviendo = false;
  const entrada = () => (history.state && history.state.ventana) || 0;
  function limpiar() {
    const e = entrada(); if (volviendo || !e || UI._abiertas.some(v => v.id === e)) return;
    volviendo = true; history.back();
  }
  addEventListener('popstate', () => {
    const propio = volviendo, v = UI._abiertas[UI._abiertas.length - 1]; volviendo = false;
    if (v && entrada() !== v.id) { if (propio) history.pushState({ ventana: v.id }, ''); else v.close(); }
    limpiar();
  });
  const C = { CFG, HAS_FB, PREVIEW, U, CAT, ROLES, PERMS, can, UI, init, DEMO_USERS, DEMO_PASS, db: null, auth: null, catById, catLabel, catPorNacimiento, puedeEvolucion, estadoCuenta };
  window.C = C;
})();
