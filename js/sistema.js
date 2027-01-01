/* ==========================================================================
   Usuarios y permisos, configuración, respaldo y mi cuenta
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CFG, ROLES, PERMS } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const rolB = k => { const r = ROLES[k] || { nombre: k, color: '#666' }; return '<span class="badge" style="background:' + r.color + '1f;color:' + r.color + '">' + esc(r.nombre) + '</span>'; };
  const MODS = [['atletas', 'Atletas'], ['cobranza', 'Cobranza'], ['nomina', 'Nómina'], ['gastos', 'Gastos'], ['documentos', 'Documentos'], ['nutricion', 'Nutrición y crecimiento'], ['informes', 'Informe mensual'], ['cartas', 'Cartas y firmas'], ['torneos', 'Torneos'], ['partidos', 'Partidos'], ['convocar', 'Convocatorias y alineación'], ['entrenamientos', 'Entrenamientos'], ['asistencia', 'Asistencia'], ['plan', 'Plan de entrenamiento'], ['grupo', 'Equipo: caja, viajes y reuniones'], ['inventario', 'Inventario'], ['organigrama', 'Organigrama'], ['envivo', 'Planilla en vivo'], ['estadisticas', 'Estadísticas'], ['usuarios', 'Usuarios'], ['config', 'Configuración'], ['cuenta', 'Su estado de cuenta']];

  App.MODS = MODS;

  App.views.usuarios = {
    title: 'Usuarios y permisos', mod: 'usuarios', sub: 'Quién entra y qué puede ver',
    render(el) {
      App.setActions('<button class="btn btn-primary btn-sm" id="nu">' + ico('plus', 'width:16px') + '<span class="lbl">Crear usuario</span></button>'); $('#nu').onclick = () => App.userForm();
      const draw = () => {
        const us = App.list('usuarios').sort((a, b) => Object.keys(ROLES).indexOf(a.rol) - Object.keys(ROLES).indexOf(b.rol)), au = App.list('auditoria').sort((a, b) => b.ts - a.ts).slice(0, 25);
        el.innerHTML = '<div class="card"><div class="card-hd"><h3>Usuarios</h3><span class="sub">' + us.length + '</span></div>' + us.map(u => '<div class="fila">' + App.avatar({ nombre: u.nombre }) + '<span class="grow"><b>' + esc(u.nombre) + '</b><small>' + esc(ROLES[u.rol] ? ROLES[u.rol].nombre : u.rol) + '. ' + esc(u.email) + (u.atletas ? '. ' + Object.keys(u.atletas).map(i => App.atleta(i)).filter(Boolean).map(U.fullName).map(esc).join(', ') : '') + '</small></span>' + (u.activo === false ? '<span class="badge b-red">Desactivado</span>' : '') + (u.id !== S.user.uid ? '<button class="btn btn-ghost btn-sm" data-u="' + u.id + '">Editar</button>' : '<span class="badge">Tú</span>') + '</div>').join('') + '</div>' +
          '<details class="card mt pliega"><summary>Qué puede hacer cada perfil</summary><div class="table-wrap mt"><table class="tbl perm"><thead><tr><th>Módulo</th>' + Object.values(ROLES).map(r => '<th>' + r.nombre + '</th>').join('') + '</tr></thead><tbody>' + MODS.map(([m, l]) => '<tr><td>' + l + '</td>' + Object.keys(ROLES).map(k => { const p = PERMS[k][m]; return '<td class="' + (p === 'e' ? 'y' : p ? 'v' : 'n') + '">' + (p === 'e' ? 'Edita' : p ? 'Ve' : '—') + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div></details>' +
          '<div class="card mt"><div class="card-hd"><h3>Actividad reciente</h3></div>' + (au.map(x => '<div class="fila"><span class="grow"><b>' + esc(x.accion) + '</b><small>' + esc(x.detalle || '') + '</small></span><small class="muted">' + esc(x.por || '') + ', ' + U.fdatetime(x.ts) + '</small></div>').join('') || App.empty('Aún no hay actividad.')) + '</div>';
        $$('[data-u]', el).forEach(b => b.onclick = () => App.userForm(Object.assign({ id: b.dataset.u }, S.data.usuarios[b.dataset.u])));
      };
      draw(); return draw;
    }
  };
  App.accesoFamilia = a => {
    const u = App.list('usuarios').find(x => ['representante', 'delegada'].includes(x.rol) && a.repEmail && x.email === a.repEmail.toLowerCase());
    if (u) { if ((u.atletas || {})[a.id]) return UI.toast('La familia ya tiene acceso con ' + u.email); return App.userForm(Object.assign({}, u, { atletas: Object.assign({}, u.atletas, { [a.id]: true }) })); }
    App.userForm(null, { rol: 'representante', nombre: a.repNombre || U.fullName(a), email: a.repEmail || '', atletas: Object.fromEntries([a].concat(a.repCedula ? App.hermanos(a).filter(h => h.estado === 'activo' && h.repCedula === a.repCedula) : []).map(h => [h.id, true])) });
  };
  App.userForm = (u, pre) => {
    const nuevo = !u; u = u || Object.assign({ rol: 'entrenador', activo: true }, pre || {}); const sel = new Set(Object.keys(u.atletas || {})), fam = x => x === 'representante' || x === 'delegada';
    UI.modal({ title: nuevo ? 'Crear usuario' : 'Editar usuario', body: UI.formHTML([{ k: 'nombre', l: 'Nombre completo', req: true, full: true }, { k: 'email', l: 'Correo para ingresar', t: 'email', req: true, full: true }].concat(nuevo ? [{ k: 'pass', l: 'Contraseña temporal', req: true, full: true, def: 'Tds' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).slice(0, 6), help: 'La persona puede cambiarla en “Mi cuenta”.' }] : [], [{ k: 'rol', l: 'Perfil', t: 'select', opts: Object.entries(ROLES).map(([k, r]) => [k, r.nombre]), ph: false, full: true }]), u) + '<p class="muted mt-s" id="rd"></p><div id="ua" class="mt"><div class="field"><label>Atletas a su cargo</label><input type="search" id="uq" placeholder="Buscar atleta"></div><div class="pend mt-s lista-alta" id="ul"></div></div><div id="uc" class="mt field"><label>Categorías donde colabora</label><div class="gs-chips">' + CFG.CATEGORIAS.slice().reverse().map(c => '<label class="chip-opt"><input type="checkbox" data-cat="' + c.id + '"' + ((u.categorias || {})[c.id] === true ? ' checked' : '') + '><span>' + esc(c.nombre) + '</span></label>').join('') + '</div></div>' + (nuevo ? '' : '<label class="check mt"><input type="checkbox" name="activo"' + (u.activo !== false ? ' checked' : '') + '><span>Puede ingresar</span></label>'),
      onOpen(ov) {
        const r = $('[name=rol]', ov), f = () => { $('#rd', ov).textContent = ROLES[r.value].desc; $('#ua', ov).classList.toggle('hidden', !fam(r.value)); $('#uc', ov).classList.toggle('hidden', r.value !== 'delegada'); }; r.onchange = f; f(); if (!nuevo) $('[name=email]', ov).disabled = true;
        const l = () => { $('#ul', ov).innerHTML = App.activos().filter(a => sel.has(a.id) || App.buscar(a, $('#uq', ov).value)).sort((a, b) => sel.has(b.id) - sel.has(a.id)).slice(0, 30).map(a => '<label><input type="checkbox" value="' + a.id + '"' + (sel.has(a.id) ? ' checked' : '') + '><span class="grow"><b>' + esc(U.fullName(a)) + '</b><small>' + esc(App.catName(a.categoria)) + '</small></span></label>').join(''); $$('#ul input', ov).forEach(i => i.onchange = () => i.checked ? sel.add(i.value) : sel.delete(i.value)); }; $('#uq', ov).oninput = l; l();
      },
      actions: [{ label: 'Cancelar' }, { label: nuevo ? 'Crear usuario' : 'Guardar', cls: 'btn-primary', onClick: async ov => {
        if (!UI.validate(ov)) return false; const d = UI.readForm(ov), ct = d.rol === 'delegada' ? Object.fromEntries($$('[data-cat]:checked', ov).map(i => [i.dataset.cat, true])) : null, at = fam(d.rol) ? Object.fromEntries([...sel].map(i => [i, true])) : null; if (at && !sel.size && d.rol !== 'delegada') { UI.toast('Elige al menos un atleta', 'warn'); return false; } if (ct && !Object.keys(ct).length) { UI.toast('Elige las categorías donde colabora', 'warn'); return false; }
        if (!nuevo) { await C.db.update('usuarios/' + u.id, Object.assign({ nombre: d.nombre, rol: d.rol, atletas: at, activo: d.activo }, ct ? { categorias: ct } : u.rol === 'delegada' ? { categorias: null } : {})); App.audit('Editó usuario', u.email); UI.toast('Usuario actualizado'); return; }
        if (d.pass.length < 6) { UI.toast('La contraseña debe tener al menos 6 caracteres', 'warn'); return false; } let uid;
        try { uid = await C.auth.createUser(d.email, d.pass); } catch (e) { UI.toast(/already/.test(e.code || '') ? 'Ese correo ya tiene usuario' : 'No se pudo crear el usuario', 'err'); return false; }
        await C.db.set('usuarios/' + uid, { nombre: d.nombre, email: d.email.toLowerCase(), rol: d.rol, atletas: at, categorias: ct, activo: true, creado: Date.now(), creadoPor: S.me.nombre }); App.audit('Creó usuario', d.email + ', ' + ROLES[d.rol].nombre);
        const tel = at ? (App.atleta([...sel][0]) || {}).repTelefono : '', m = 'Hola, ' + d.nombre.split(' ')[0] + '. Este es tu acceso a la plataforma de ' + CFG.CLUB.nombreCorto + ':\n\n' + C.Share.baseUrl() + 'app.html\nUsuario: ' + d.email.toLowerCase() + '\nContraseña: ' + d.pass + '\n\nCámbiala al entrar, en “Mi cuenta”. Para tenerla en tu teléfono con el escudo del club, toca “Descargar la app”.';
        setTimeout(() => UI.modal({ title: 'Usuario creado', size: 'sm', body: '<p style="white-space:pre-line;line-height:1.6">' + esc(m) + '</p>', actions: [{ label: 'Copiar', onClick: () => { C.Share.copy(m); return false; } }, { label: 'Enviar por WhatsApp', cls: 'btn-wa', onClick: () => U.wa(tel || '', m) }] }), 250);
      } }] });
  };

  App.views.config = {
    title: 'Configuración', mod: 'config', sub: 'Valores, datos del club y firmas',
    render(el) {
      const c = App.cfg(); const draw = () => {
        const p = App.priv();
        el.innerHTML = '<form id="cf"><div class="grid g2"><div class="card"><div class="card-hd"><h3>Valores en USD</h3></div>' + UI.formHTML([{ k: 'inscripcion', l: 'Inscripción', t: 'number', min: 0, step: '0.01' }, { k: 'mensualidad', l: 'Mensualidad', t: 'number', min: 0, step: '0.01' }, { k: 'diaVence', l: 'Día en que vence', t: 'number', min: 1, max: 28 }, { k: 'tasa', l: 'Tasa del día (Bs. por USD)', t: 'number', min: 0, step: '0.0001' }, { k: 'cuentaPago', l: 'Datos para pagar', t: 'textarea', full: true, help: 'Salen en el estado de cuenta, los recordatorios y el portal de la familia.' }], c) + '<p class="muted mt">El costo de cada torneo se escribe en el torneo.</p></div>' +
          '<div class="card"><div class="card-hd"><h3>Club</h3></div>' + UI.formHTML([{ k: 'whatsappAdmin', l: 'WhatsApp que recibe las fichas', t: 'tel', full: true }, { k: 'sedesT', l: 'Canchas, una por línea', t: 'textarea', full: true, def: [].concat(c.sedes || CFG.SEDES).join('\n') }], c) + '</div></div>' +
          '<div class="card mt"><div class="card-hd"><h3>Firmas y consecutivos de los documentos</h3></div><p class="muted mb">Solo la administración ve estos datos.</p>' + UI.formHTML([{ k: 'presidenteCedula', l: 'Cédula del presidente, para los convenios' }, { k: 'solvenciaUltima', l: 'Último número de solvencia usado', t: 'number', min: 0, def: CFG.FINANZAS.solvenciaDesde - 1 }], p) + '<div class="grid g2 mt">' + [['director', 'firmaDirector', CFG.CLUB.director, CFG.CLUB.cargoDirector], ['presidente', 'firmaPresidente', CFG.CLUB.presidente, 'Presidente']].map(f => '<div class="cf-fir"><b>' + esc(f[2]) + '</b><small>' + esc(f[3]) + '</small>' + (p[f[1]] ? '<img src="' + p[f[1]] + '" alt="Firma guardada">' : '<p class="muted">Sin firma guardada</p>') + '<div class="row-wrap"><button type="button" class="btn btn-ghost btn-sm" data-fg="' + f[0] + '">' + (p[f[1]] ? 'Cambiar' : 'Firmar o subir foto') + '</button>' + (p[f[1]] ? '<button type="button" class="lnk" data-fq="' + f[1] + '">Quitar</button>' : '') + '</div></div>').join('') + '</div></div>' +
          '<div class="row-wrap mt"><button class="btn btn-primary btn-lg" type="submit">Guardar configuración</button><button class="btn btn-ghost btn-lg" type="button" id="bk">Descargar respaldo</button>' + (C.HAS_FB ? '' : '<button class="btn btn-danger btn-lg" type="button" id="rs">Reiniciar datos de prueba</button>') + '</div></form>';
        $('#cf', el).onsubmit = async e => { e.preventDefault(); if (!UI.validate(e.target)) return; const d = UI.readForm(e.target), pr = { presidenteCedula: d.presidenteCedula || null, solvenciaUltima: +d.solvenciaUltima || 0 }; d.sedes = d.sedesT.split('\n').map(x => x.trim()).filter(Boolean); ['sedesT', 'presidenteCedula', 'solvenciaUltima'].forEach(k => delete d[k]); d.whatsappAdmin = U.tel(d.whatsappAdmin); if (+d.tasa) d.tasaFecha = U.today(); await C.db.update('config/publico', d); await C.db.update('config/privado', pr); App.audit('Cambió la configuración', ''); UI.toast('Configuración guardada'); };
        $$('[data-fg]', el).forEach(b => b.onclick = () => App.firmaGuardada(b.dataset.fg, draw)); $$('[data-fq]', el).forEach(b => b.onclick = async () => { await C.db.remove('config/privado/' + b.dataset.fq); draw(); });
        $('#bk', el).onclick = () => { const o = {}; ['atletas', 'cuentas', 'torneos', 'tarifas', 'partidos', 'entrenamientos', 'plan', 'grupos', 'informesGrupo', 'inventario', 'organigrama', 'patrocinadores', 'movimientos', 'fijos', 'presupuesto', 'nomina', 'nutricion', 'informes', 'cartas', 'documentos', 'config'].forEach(k => { o[k] = S.data[k] || {}; }); U.saveBlob(new Blob([JSON.stringify(o)], { type: 'application/json' }), 'Respaldo_' + CFG.CLUB.sigla + '_' + U.today() + '.json'); };
        if ($('#rs', el)) $('#rs', el).onclick = async () => { if (!await UI.confirm('Se borran las fichas y pagos de prueba de este navegador y vuelven los ejemplos.', { danger: true, ok: 'Reiniciar' })) return; Object.keys(localStorage).filter(k => k.startsWith(CFG.ID + '_') && !k.endsWith('session')).forEach(k => localStorage.removeItem(k)); location.reload(); };
      };
      draw(); return () => { }; // no repinta mientras se escribe
    }
  };

  App.views.perfil = {
    title: 'Mi cuenta', mod: 'perfil', sub: '',
    render(el) {
      el.innerHTML = '<div class="grid g2"><div class="card"><div class="row">' + App.avatar({ nombre: S.me.nombre }, 'lg') + '<div><h3>' + esc(S.me.nombre) + '</h3><p class="muted">' + esc(S.user.email) + '</p>' + rolB(S.me.rol) + '</div></div><p class="muted mt">' + ROLES[S.me.rol].desc + '</p><button class="btn btn-ghost mt" id="so">Cerrar sesión</button></div><form class="card" id="pw"><div class="card-hd"><h3>Cambiar contraseña</h3></div>' + UI.formHTML([{ k: 'a', l: 'Contraseña nueva', t: 'password', req: true }, { k: 'b', l: 'Repítela', t: 'password', req: true }]) + '<button class="btn btn-primary mt">Cambiar contraseña</button></form></div>' + App.misFunciones();
      $('#so', el).onclick = () => C.auth.logout();
      $('#pw', el).onsubmit = async e => { e.preventDefault(); const d = UI.readForm(e.target); if (d.a.length < 6) return UI.toast('Debe tener al menos 6 caracteres', 'warn'); if (d.a !== d.b) return UI.toast('Las contraseñas no coinciden', 'warn'); try { await C.auth.changePassword(d.a); e.target.reset(); UI.toast('Contraseña cambiada'); } catch (x) { UI.toast(/recent/.test(x.code || '') ? 'Cierra sesión, vuelve a entrar e inténtalo de nuevo' : 'No se pudo cambiar', 'err', 5000); } };
      return () => { };
    }
  };
})();
