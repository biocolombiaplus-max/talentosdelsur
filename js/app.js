/* ==========================================================================
   Plataforma: estructura, sesión, rutas y utilidades de módulos
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C; const { U, UI, CAT, CFG, ROLES, PERMS } = C;
  const $ = U.$, $$ = U.$$, esc = U.esc;

  /* ───────── Íconos ───────── */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    ball: '<circle cx="12" cy="12" r="10"/><path d="m12 7 4 3-1.5 5h-5L8 10z"/><path d="M12 2v5M16 10l5-1.5M14.5 15l3 4.5M9.5 15l-3 4.5M8 10 3 8.5"/>',
    live: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/>',
    train: '<path d="M6.5 6.5h11M6.5 17.5h11M4 9v6M20 9v6M7 5v14M17 5v14"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v-4M12 15V8M17 15v-7"/>',
    wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M16 13h2M2 10h20M6 6V4h12v2"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.16V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.82-1.16l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.27 14H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.16-2.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.27V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.16l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.73 10H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7A2 2 0 0 1 22 16.9z"/>',
    pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    gift: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.500a2.500 2.500 0 1 0 0-5C13 2 12 7 12 7z"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    whistle: '<circle cx="9" cy="14" r="6"/><path d="M9 8h12v4l-6.300 1M9 2v2M4 4l1.500 1.500M14 4l-1.500 1.500"/><circle cx="9" cy="14" r="1.500"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8M7.500 5.500l9 5"/>',
    org: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 7v5M5 16v-4h14v4"/>',
    ok: '<path d="m4 12.500 5 5L20 6.500"/>',
    plan: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16M2 9h3v6H2M22 9h-3v6h3"/><circle cx="12" cy="12" r="2.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    wa: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    team: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.500c.5-1.700 1.700-2.500 3.200-2.500s2.700.8 3.200 2.500M15 9.500h3M15 13.500h3"/>',
    report: '<path d="M9 4h6v3H9zM15 5.500h3a1 1 0 0 1 1 1V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1h3"/><path d="m9 14.500 2.200 2.200L15.500 12"/>',
    receipt: '<path d="M5 2v20l2.500-1.500L10 22l2-1.500L14 22l2.500-1.500L19 22V2l-2.500 1.500L14 2l-2 1.500L10 2 7.500 3.500z"/><path d="M9 9h6M9 13h6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z"/>'
  };
  const ico = (n, s = '') => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (s ? ' style="' + s + '"' : '') + '>' + (P[n] || '') + '</svg>';

  /* ───────── Estado ───────── */
  const App = {
    ico, P, views: {}, ui: {},
    S: { user: null, me: null, rol: null, data: {} },
    unsubs: [], current: null, refresh: null
  };
  window.App = App;
  const S = App.S;

  const NAV = [
    { g: 'Club' },
    { id: 'inicio', label: 'Inicio', icon: 'home', mod: 'inicio' },
    { id: 'grupo', get label() { return App.esDelegada() ? 'Mi equipo' : 'Equipos y delegadas'; }, corto: 'Equipo', icon: 'whistle', mod: 'grupo', menu: () => !App.esDelegada() && S.rol !== 'logistica' },
    { id: 'cuenta', label: 'Estado de cuenta', corto: 'Cuenta', icon: 'wallet', mod: 'cuenta' },
    { id: 'patrocinadores', label: 'Patrocinadores', corto: 'Beneficios', icon: 'star', mod: 'patrocinadores', resalta: () => S.rol === 'representante', menu: () => S.rol !== 'representante' || App.esDelegada(), count: () => App.beneficiosNuevos() },
    { id: 'dashboard', label: 'Resumen', icon: 'home', mod: 'dashboard' },
    { id: 'atletas', label: 'Atletas', icon: 'users', mod: 'atletas', count: () => App.can('atletas', 'e') ? App.pendientes().length : 0 },
    { id: 'fichas', label: 'Revisar y firmar', icon: 'pen', mod: 'config', menu: true, count: () => App.porRevisar().length },
    { id: 'cumples', label: 'Cumpleaños', icon: 'gift', mod: 'atletas', menu: true, count: () => App.cumples(0).filter(o => !o.listo).length },
    { g: 'Administrativo' },
    { id: 'cobranza', label: 'Cobranza', icon: 'wallet', mod: 'cobranza', count: () => App.reportes ? App.reportes().length : 0 },
    { id: 'nomina', label: 'Nómina', icon: 'team', mod: 'nomina', menu: true, count: () => App.nominaPendientes() },
    { id: 'gastos', label: 'Gastos', icon: 'receipt', mod: 'gastos', count: () => App.fijosVencidos() },
    { id: 'inventario', label: 'Inventario', icon: 'box', mod: 'inventario', menu: () => S.rol !== 'logistica', count: () => App.invAvisos() },
    { id: 'organigrama', label: 'Organigrama', icon: 'org', mod: 'organigrama', menu: true },
    { id: 'documentos', label: 'Documentos', icon: 'doc', mod: 'documentos' },
    { id: 'cartas', get label() { return S.rol === 'representante' ? 'Documentos y firmas' : 'Cartas y firmas'; }, icon: 'pen', mod: 'cartas', menu: true, count: () => App.cartasPorFirmar ? App.cartasPorFirmar().length : 0 },
    { g: 'Deportivo' },
    { id: 'nutricion', get label() { return S.rol === 'representante' ? 'Crecimiento' : 'Nutrición'; }, icon: 'regla', mod: 'nutricion', menu: () => S.rol === 'representante' || App.can('cobranza') || App.can('plan', 'e') },
    { id: 'informes', get label() { return S.rol === 'representante' ? 'Informe mensual' : 'Informes mensuales'; }, icon: 'report', mod: 'informes', menu: true },
    { id: 'torneos', label: 'Torneos', icon: 'trophy', mod: 'torneos', menu: () => App.can('nutricion') && !App.can('cobranza') },
    { id: 'partidos', label: 'Partidos', icon: 'ball', mod: 'partidos' },
    { id: 'plan', label: 'Plan de entrenamiento', corto: 'Plan', icon: 'plan', mod: 'plan', menu: () => App.can('cobranza') },
    { id: 'entrenamientos', label: 'Entrenamientos', icon: 'train', mod: 'entrenamientos' },
    { id: 'envivo', label: 'Planilla en vivo', icon: 'live', mod: 'envivo', menu: () => App.esDelegada() },
    { id: 'estadisticas', label: 'Estadísticas', icon: 'chart', mod: 'estadisticas' },
    { g: 'Sistema' },
    { id: 'usuarios', label: 'Usuarios y permisos', icon: 'shield', mod: 'usuarios' },
    { id: 'config', label: 'Configuración', icon: 'gear', mod: 'config' },
    { id: 'perfil', label: 'Mi cuenta', icon: 'user', mod: 'perfil' }
  ];

  App.can = (mod, lvl) => C.can(S.me ? S.me.rol : S.rol, mod, lvl);
  App.list = k => U.list(S.data[k]);
  App.atletas = () => App.list('atletas');
  App.activos = () => App.atletas().filter(s => s.estado === 'activo');
  App.pendientes = () => App.atletas().filter(s => s.estado === 'pendiente');
  /* Hermanos: comparten representante, padre o madre (por cédula) */
  App.hermanos = a => { const ks = ['repCedula', 'padreCedula', 'madreCedula'], m = ks.map(k => a[k]).filter(Boolean); return App.atletas().filter(b => b.id !== a.id && !['rechazado', 'inactivo'].includes(b.estado) && ks.some(k => b[k] && m.includes(b[k]))); };
  App.hermanosHTML = (a, base) => { const l = App.hermanos(a); return l.length ? '<p class="hermanos">' + (l.length > 1 ? 'Hermanos: ' : 'Hermano o hermana: ') + l.map(h => '<a href="#/' + (base && App.sinFirma(h) ? base : 'atleta') + '/' + h.id + '">' + esc(U.fullName(h)) + '</a>').join(', ') + '</p>' : ''; };
  App.atleta = id => { const a = (S.data.atletas || {})[id]; return a ? Object.assign({ id }, a) : null; };
  App.catName = id => id === 'todas' ? 'Todas las categorías' : C.catLabel(id);
  App.catBadge = id => { const c = C.catById(id), k = c ? c.color : '#3d342a'; return '<span class="badge" style="background:' + k + '1f;color:' + k + '">' + esc(App.catName(id)) + '</span>'; };
  App.cfg = () => Object.assign({}, CFG.FINANZAS, CFG.CLUB, S.data.config || {});
  App.avatar = (s, cls = '') => '<span class="avatar ' + cls + '">' + (s && s.foto ? '<img src="' + s.foto + '" alt="">' : esc(U.initials(U.fullName(s || {}) || (s && s.nombre)))) + '</span>';
  App.estadoBadge = e => ({ activo: '<span class="badge b-green">Activo</span>', pendiente: '<span class="badge b-gold">Por aprobar</span>', inactivo: '<span class="badge">Inactivo</span>', rechazado: '<span class="badge b-red">Rechazado</span>' }[e] || '<span class="badge">' + esc(e || '—') + '</span>');
  App.go = (route) => { location.hash = '#/' + route; };
  App.setActions = html => { $('#tbActions').innerHTML = html || ''; };
  App.audit = (accion, detalle) => { if (S.rol !== 'representante') C.db.push('auditoria', { accion, detalle: detalle || '', por: S.me ? S.me.nombre : '', uid: S.user ? S.user.uid : '', ts: Date.now() }).catch(() => { }); };

  /* ───────── Arranque ───────── */
  async function boot() {
    // Modo demostración: app.html?demo=super | admin | deportivo | planificacion | entrenador | logistica | representante | delegada
    const dq = new URLSearchParams(location.search).get('demo');
    if (dq && !C.HAS_FB) {
      const d = C.DEMO_USERS.find(x => x.rol === dq.toLowerCase() || x.email.split('@')[0] === dq.toLowerCase());
      if (d) { localStorage.setItem(CFG.ID + '_demo_session', d.email); }
      history.replaceState(null, '', location.pathname + location.hash);
    }
    await C.init();
    if (!C.HAS_FB) { $('#demoLogin').classList.remove('hidden'); $('#demoBar').classList.remove('hidden'); renderDemoUsers(); }
    else {
      C.db.get('config/publico/bootstrap').then(v => { if (!v) $('#setupBox').classList.remove('hidden'); }).catch(() => { });
    }
    C.auth.onChange(async u => {
      if (S.creando) return; // se está creando el superusuario: aún no tiene perfil
      cleanup();
      S.user = u;
      if (!u) { showLogin(); return; }
      try {
        // La base puede tardar un instante en reconocer la sesión nueva
        let me; for (let i = 0; ; i++) { try { me = await C.db.get('usuarios/' + u.uid); break; } catch (e) { if (i > 4) throw e; await new Promise(r => setTimeout(r, 300 * (i + 1))); } }
        if (S.user !== u) return; // cambió de usuario mientras cargaba
        if (!me || me.activo === false || !ROLES[me.rol]) {
          UI.toast(me && me.activo === false ? 'Tu usuario está desactivado. Contacta al administrador.' : 'Tu usuario no tiene perfil asignado en el club.', 'err', 6000);
          await C.auth.logout(); return;
        }
        S.me = me; S.rol = me.rol === 'delegada' ? 'representante' : me.rol; // la delegada es familia y además convoca
        startApp();
      } catch (e) { console.error(e); UI.toast('No se pudo cargar tu perfil', 'err'); await C.auth.logout(); }
    });
  }

  function showLogin() {
    $('#boot').classList.add('hidden'); $('#shell').classList.add('hidden'); $('#login').classList.remove('hidden');
  }
  function renderDemoUsers() {
    $('#demoUsers').innerHTML = C.DEMO_USERS.map(d => '<button type="button" data-email="' + d.email + '"><b>' + esc(ROLES[d.rol].nombre) + '</b><span>' + d.email + '</span></button>').join('');
    $$('#demoUsers button').forEach(b => b.onclick = () => C.auth.login(b.dataset.email, C.DEMO_PASS).catch(e => UI.toast(e.message, 'err')));
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target; const btn = f.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Ingresando…';
    try { await C.auth.login(f.email.value, f.pass.value); }
    catch (er) { UI.toast(/invalid|wrong|not-found|credential/i.test(er.code || er.message) ? 'Correo o contraseña incorrectos' : (er.message || 'Error al ingresar'), 'err'); }
    btn.disabled = false; btn.textContent = 'Ingresar';
  });
  $('#forgotBtn').onclick = async () => {
    const email = $('#loginForm').email.value.trim();
    if (!email) return UI.toast('Escribe tu correo y vuelve a pulsar', 'warn');
    try { await C.auth.resetPassword(email); UI.toast('Te enviamos un correo para restablecer la contraseña'); } catch (e) { UI.toast('No se pudo enviar el correo', 'err'); }
  };
  $('#setupBtn').onclick = () => {
    UI.modal({
      title: 'Superusuario del club', size: 'sm',
      body: '<p class="muted mb">Esta cuenta tendrá control total del club. Solo se puede crear una vez.</p>' + UI.formHTML([
        { k: 'nombre', l: 'Nombre completo', req: true, full: true }, { k: 'email', l: 'Correo', t: 'email', req: true, full: true },
        { k: 'pass', l: 'Contraseña (mín. 6)', t: 'password', req: true, full: true }]),
      actions: [{ label: 'Cancelar' }, {
        label: 'Crear superusuario', cls: 'btn-primary', onClick: async ov => {
          if (!UI.validate(ov)) return false; const d = UI.readForm(ov);
          if (d.pass.length < 6) { UI.toast('La contraseña debe tener al menos 6 caracteres', 'warn'); return false; }
          S.creando = true;
          try {
            let uid; try { uid = await C.auth.createSelf(d.email, d.pass); } catch (e) { if (!/already/.test(e.code || '')) throw e; await C.auth.login(d.email, d.pass); uid = C.auth.auth.currentUser.uid; } // retoma un intento a medias
            await C.db.update('', { ['usuarios/' + uid]: { nombre: d.nombre, email: d.email.toLowerCase(), rol: 'super', activo: true, creado: Date.now() }, 'config/publico/bootstrap': true });
          } catch (e) { console.error(e); S.creando = false; UI.toast(/operation-not-allowed|configuration-not-found/.test(e.code || '') ? 'Falta activar “Correo electrónico/contraseña” en Firebase Authentication' : /permission/i.test(e.code || e.message) ? 'Faltan las reglas de la base de datos en Firebase, o ya existe un superusuario' : /already|wrong|invalid-cred/.test(e.code || '') ? 'Ese correo ya existe con otra contraseña' : 'No se pudo crear. Revisa la conexión.', 'err', 7000); return false; }
          UI.toast('Superusuario creado'); location.reload();
        }
      }]
    });
  };
  $('#logoutBtn').onclick = () => C.auth.logout();
  $('#menuBtn').onclick = () => { $('#side').classList.add('open'); $('#sideOv').classList.add('open'); };
  $('#sideOv').onclick = closeSide;
  function closeSide() { $('#side').classList.remove('open'); $('#sideOv').classList.remove('open'); }

  /* ───────── Suscripciones según rol ───────── */
  function cleanup() { App.unsubs.forEach(f => f()); App.unsubs = []; S.data = {}; }
  const rerender = U.debounce(() => { (App.hooks || []).forEach(h => { try { h(); } catch (e) { console.warn(e); } }); if (App.refresh) { try { App.refresh(); } catch (e) { console.error(e); } } buildNav(); }, 120);
  App.rerender = () => rerender();
  function sub(key, path) { App.unsubs.push(C.db.on(path, v => { S.data[key] = v || {}; rerender(); })); }

  function startApp() {
    ['partidos', 'entrenamientos', 'torneos', 'patrocinadores'].forEach(k => sub(k, k));
    sub('config', 'config/publico');
    if (S.rol === 'representante') {
      const ids = Object.keys(S.me.atletas || {}); S.atletaId = ids.includes(S.atletaId) ? S.atletaId : ids[0] || '';
      ['atletas', 'cuentas', 'reportesPago', 'nutricion', 'informes', 'cartas'].forEach(k => { S.data[k] = {}; ids.forEach(id => App.unsubs.push(C.db.on(k + '/' + id, v => { if (v) S.data[k][id] = v; else delete S.data[k][id]; rerender(); }))); });
    } else if (App.can('atletas')) { sub('atletas', 'atletas'); if (App.can('nutricion')) sub('nutricion', 'nutricion'); if (App.can('informes')) sub('informes', 'informes'); }
    if (App.can('cobranza')) { ['cuentas', 'reportesPago', 'tarifas', 'adjuntos', 'cobros'].forEach(k => sub(k, k)); sub('movimientos', 'finanzas/movimientos'); }
    if (App.can('plan')) sub('plan', 'plan'); sub('organigrama', 'organigrama'); if (App.can('inventario')) sub('inventario', 'inventario'); if (App.can('grupo') && S.me.rol !== 'delegada') { sub('grupos', 'grupos'); sub('informesGrupo', 'informesGrupo'); }
    if (App.can('nomina')) sub('nomina', 'nomina'); if (App.can('cartas', 'e')) sub('cartas', 'cartas');
    if (App.can('gastos')) { sub('fijos', 'finanzas/fijos'); sub('presupuesto', 'finanzas/presupuesto'); }
    if (App.can('atletas', 'e') || S.rol === 'logistica') sub('plantel', 'plantel');
    if (S.me.rol === 'delegada') { S.data.plantel = {}; S.data.grupos = {}; Object.keys(S.me.categorias || {}).forEach(c => App.unsubs.push(C.db.on('grupos/' + c, v => { S.data.grupos[c] = v || {}; rerender(); }))); Object.keys(S.me.categorias || {}).forEach(c => App.unsubs.push(C.db.on('plantel/' + c, v => { S.data.plantel[c] = v || {}; rerender(); }))); }
    if (App.can('documentos')) sub('documentos', 'documentos');
    if (App.can('config')) sub('privado', 'config/privado');
    if (App.can('usuarios')) { sub('usuarios', 'usuarios'); sub('auditoria', 'auditoria'); }

    $('#login').classList.add('hidden'); $('#boot').classList.add('hidden'); $('#shell').classList.remove('hidden');
    $('#me').innerHTML = App.avatar({ nombre: S.me.nombre }) + '<div style="min-width:0"><b>' + esc(S.me.nombre) + '</b><span class="badge" style="background:' + ROLES[S.me.rol].color + '22;color:' + ROLES[S.me.rol].color + '">' + esc(S.me.cargo || ROLES[S.me.rol].nombre) + '</span></div>';
    buildNav();
    route();
  }

  function navItems() {
    const sinHijos = App.esDelegada() && !Object.keys(S.me.atletas || {}).length; return NAV.filter(n => n.g || (App.can(n.mod) && !(sinHijos && ['inicio', 'cuenta', 'nutricion', 'informes', 'cartas'].includes(n.id))));
  }
  function buildNav() {
    const items = navItems(); const cur = (location.hash.split('/')[1] || '');
    let html = ''; let pendingGroup = null;
    items.forEach(n => {
      if (n.g) { pendingGroup = n.g; return; }
      if (pendingGroup) { html += '<div class="grp">' + pendingGroup + '</div>'; pendingGroup = null; }
      const c = n.count ? n.count() : 0;
      html += '<a href="#/' + n.id + '" class="' + ((cur === n.id || (cur === 'atleta' && n.id === 'atletas')) ? 'on' : '') + (n.resalta && n.resalta() ? ' resalta' : '') + '">' + ico(n.icon) + '<span>' + n.label + '</span>' + (c ? '<span class="cnt">' + c + '</span>' : '') + '</a>';
    });
    $('#nav').innerHTML = html;
    const bn = items.filter(n => !n.g && !(typeof n.menu === 'function' ? n.menu() : n.menu)).slice(0, 4);
    $('#bottomNav').innerHTML = bn.map(n => '<a href="#/' + n.id + '" class="' + ((cur === n.id || (cur === 'atleta' && n.id === 'atletas')) ? 'on' : '') + (n.resalta && n.resalta() ? ' resalta' : '') + '">' + ico(n.icon) + (n.resalta && n.count() ? '<i class="bn-n">' + n.count() + '</i>' : '') + '<span>' + (n.corto || n.label.split(' ')[0]) + '</span></a>').join('') + '<a href="javascript:void 0" id="moreBtn">' + ico('menu') + '<span>Más</span></a>';
    $('#moreBtn').onclick = () => $('#menuBtn').click();
  }

  function route() {
    closeSide(); $$('.modal-ov').forEach(m => m.remove());
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    let id = parts[0];
    const def = App.esDelegada() && !Object.keys(S.me.atletas || {}).length ? 'grupo' : S.rol === 'representante' ? 'inicio' : 'dashboard'; if (def === 'grupo' && id === 'inicio') id = '';
    if (!id || !App.views[id] || !App.can(App.views[id].mod || id)) id = def;
    if (('#/' + id) !== '#/' + parts[0]) { history.replaceState(null, '', '#/' + id + (parts[1] && id === parts[0] ? '/' + parts[1] : '')); }
    const v = App.views[id];
    App.current = id; App.setActions('');
    document.body.classList.toggle('no-top', !!v.hideTop);
    $('#viewTitle').textContent = typeof v.title === 'function' ? v.title() : v.title;
    $('#viewSub').textContent = v.sub ? (typeof v.sub === 'function' ? v.sub() : v.sub) : '';
    const el = $('#view'); el.innerHTML = '';
    App.refresh = null;
    try { const r = v.render(el, parts.slice(1)); App.refresh = typeof r === 'function' ? r : () => { el.innerHTML = ''; const rr = v.render(el, parts.slice(1)); if (typeof rr === 'function') App.refresh = rr; }; }
    catch (e) { console.error(e); el.innerHTML = '<div class="empty">Ocurrió un error mostrando este módulo.</div>'; }
    if (App.alNavegar) App.alNavegar(id); buildNav(); window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => { if (S.user && S.me) route(); });

  /* ───────── Utilidades de módulos ───────── */
  App.nextEvents = (cat, n = 6, aid) => {
    const today = U.today();
    const ps = App.list('partidos').filter(p => p.fecha >= today && p.estado !== 'finalizado' && (!cat || p.categoria === cat || (aid && ((p.convocados || {})[aid] || (((S.data.torneos || {})[p.torneoId] || {}).inscritos || {})[aid])))).map(p => Object.assign({ _t: 'partido' }, p));
    const ts = App.list('entrenamientos').filter(t => t.fecha >= today && (!cat || t.categoria === cat || t.categoria === 'todas')).map(t => Object.assign({ _t: 'entreno' }, t));
    return ps.concat(ts).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)).slice(0, n);
  };
  App.result = p => p.gf > p.gc ? 'W' : p.gf < p.gc ? 'L' : 'D';
  App.evRow = e => {
    const d = U.parseDate(e.fecha);
    const box = '<div class="datebox"><b>' + d.getDate() + '</b><span>' + U.MESES[d.getMonth()].slice(0, 3) + '</span></div>';
    if (e._t === 'entreno') return '<div class="ev">' + box + '<div class="info"><b>' + esc(e.tema || 'Entrenamiento') + '</b><span>' + esc(U.DIAS[d.getDay()]) + ' · ' + esc(e.hora || '') + ' · ' + esc(e.lugar || '') + '</span><div class="mt-s">' + App.catBadge(e.categoria) + '</div></div><span class="badge b-cyan">Entrenamiento</span></div>';
    const fin = e.estado === 'finalizado';
    return '<div class="ev">' + box + '<div class="info"><b>' + (e.local ? CFG.CLUB.nombreCorto + ' vs ' : '') + esc(e.rival) + (e.local ? '' : ' vs ' + CFG.CLUB.nombreCorto) + '</b><span>' + esc(U.DIAS[d.getDay()]) + ' · ' + esc(e.hora || '') + ' · ' + esc(e.sede || '') + '</span><div class="mt-s">' + App.catBadge(e.categoria) + ' <span class="badge">' + esc(e.tipo || '') + '</span></div></div>' +
      (fin ? '<span class="score res-' + App.result(e) + '">' + e.gf + ' - ' + e.gc + '</span>' : e.estado === 'en_vivo' ? '<span class="badge b-red"><span class="live-dot"></span> En vivo</span>' : '<span class="badge b-orange">Programado</span>') + '</div>';
  };
  App.kpi = (lbl, val, foot, icon, color, accent) => '<div class="card kpi' + (accent ? ' accent' : '') + '"><div class="ico" style="background:' + color + '22;color:' + color + '">' + ico(icon) + '</div><div class="lbl">' + lbl + '</div><div class="val">' + val + '</div><div class="foot">' + (foot || '') + '</div></div>';
  App.money = U.money;
  App.priv = () => S.data.privado || {};
  App.empty = (t, extra) => '<div class="empty">' + esc(t) + (extra || '') + '</div>';
  App.opts = (l, v, todo) => (todo ? '<option value="">' + esc(todo) + '</option>' : '') + l.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(a) + '"' + (String(a) === String(v) ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('');
  App.catOpts = todas => (todas ? [['todas', 'Todas las categorías']] : []).concat(CFG.CATEGORIAS.map(c => [c.id, C.catLabel(c.id)]).reverse());
  App.perfilBadge = t => { const p = CFG.PERFILES[t] || CFG.PERFILES.regular; return '<span class="badge" style="background:' + p.color + '1f;color:' + p.color + '">' + esc(p.nombre) + '</span>'; };
  App.boot = boot;
})();
