/* ==========================================================================
   Resumen, base de datos de atletas, aprobación de ingresos y ficha
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CAT, CFG, ROLES } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const nivel = id => (CFG.NIVELES.find(n => n.id === id) || { nombre: 'Nuevo ingreso' }).nombre;
  const buscar = (a, q) => !q || [U.fullName(a), a.documento, a.repNombre, a.repTelefono, '0' + U.tel(a.repTelefono).replace(/^58/, ''), a.dorsal].join(' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim());
  App.buscar = buscar;

  /* ═══════════════════════ RESUMEN ═══════════════════════ */
  App.views.dashboard = {
    title: 'Resumen', mod: 'dashboard', sub: () => U.fdate(U.today(), 'long'),
    render(el) {
      const plata = App.can('cobranza'), ath = App.can('atletas'), act = App.activos(), pend = App.pendientes();
      const list = k => App.list(k), hoy = U.today(), ym = U.ym();
      const prox = list('partidos').filter(p => p.estado !== 'finalizado' && p.fecha >= hoy).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
      const ent = list('entrenamientos').filter(t => t.fecha >= hoy); const k = [];
      if (ath) k.push(App.kpi('Atletas activos', act.length, new Set(act.map(a => a.categoria)).size + ' categorías', 'users', '#c40a1a'));
      if (App.can('atletas', 'e')) k.push(App.kpi('Por aprobar', pend.length, pend.length ? '<a href="#/fichas">Revisar y firmar</a>' : 'Sin fichas en espera', 'clock', '#8a6d00'));
      if (plata) {
        const e = act.map(a => App.cuenta(a.id)), debe = e.reduce((t, x) => t + x.debe, 0), mora = e.filter(x => x.mora > 0).length;
        const ing = list('movimientos').filter(m => m.tipo === 'ingreso' && (m.fecha || '').slice(0, 7) === ym).reduce((t, m) => t + (+m.monto || 0), 0);
        k.push(App.kpi('Por cobrar', U.money(debe), '<a href="#/cobranza">' + mora + ' con pagos vencidos</a>', 'alert', '#b42318'), App.kpi('Recaudado en ' + U.MESES[new Date().getMonth()].toLowerCase(), U.money(ing), '<a href="#/cobranza/caja">Ver caja</a>', 'wallet', '#0f7031'));
      } else k.push(App.kpi('Partidos por jugar', prox.length, prox[0] ? 'El próximo: ' + U.fdate(prox[0].fecha, 'dm') : 'Nada programado', 'ball', '#0f7031'), App.kpi('Sesiones programadas', ent.length, '<a href="#/entrenamientos">Ver entrenamientos</a>', 'train', '#5b4bb5'));
      const q = [];
      if (App.can('atletas', 'e')) q.push(['invite', 'wa', 'Enviar el formulario de inscripción', 'btn-wa']);
      if (App.can('cobranza', 'e')) q.push(['pago', 'wallet', 'Registrar un pago'], ['deuda', 'plus', 'Agregar una deuda']);
      if (App.can('documentos', 'e')) q.push(['doc', 'doc', 'Generar un documento']);
      if (App.can('partidos', 'e')) q.push(['partido', 'ball', 'Programar un partido']);
      if (App.can('entrenamientos', 'e')) q.push(['sesion', 'train', 'Programar un entrenamiento']);
      if (App.can('inventario')) q.push(['inv', 'box', 'Entregar o devolver material']); if (S.rol === 'logistica') q.push(['viaje', 'pin', 'Organizar un viaje']);
      if (App.can('plan')) q.push(['plan', 'plan', App.can('plan', 'e') ? 'Plan de la semana' : 'Informe de entrenamiento']);
      const cumple = ath ? App.cumples(30) : [];
      const porCat = CFG.CATEGORIAS.map(c => [c, act.filter(a => a.categoria === c.id).length]).filter(x => x[1]).reverse(), mx = Math.max(1, ...porCat.map(x => x[1]));
      el.innerHTML = '<div class="hola"><img src="assets/escudo-256.png" alt=""><div><h3>Hola, ' + esc((S.me.nombre || '').split(' ')[0]) + '</h3><span>' + esc(ROLES[S.rol].nombre) + '. Temporada ' + CFG.TEMPORADA + '</span></div></div>' + (ath ? App.cumpleBanner() : '') + '<div class="grid g4 mt">' + k.join('') + '</div>' + (ath && !plata ? App.nutriResumen() : '') +
        '<div class="grid g2 mt"><div class="card"><div class="card-hd"><h3>Agenda</h3><a href="#/partidos">Ver partidos</a></div>' + (App.nextEvents(null, 5).map(App.evRow).join('') || App.empty('No hay partidos ni entrenamientos programados.')) + '</div>' +
        '<div class="card"><div class="card-hd"><h3>Hacer ahora</h3></div><div class="grid quick">' + q.map(x => '<button class="btn ' + (x[3] || 'btn-ghost') + '" data-q="' + x[0] + '">' + ico(x[1], 'width:18px') + ' ' + x[2] + '</button>').join('') + '</div></div></div>' +
        (ath ? '<div class="grid g2 mt"><div class="card"><div class="card-hd"><h3>Atletas por categoría</h3></div>' + (porCat.map(([c, n]) => '<a class="barra" href="#/atletas/cat-' + c.id + '"><span>' + esc(C.catLabel(c.id)) + '</span><i><b style="width:' + n / mx * 100 + '%;background:' + c.color + '"></b></i><em>' + n + '</em></a>').join('') || App.empty('Aún no hay atletas activos.')) + '</div>' +
          '<div class="card"><div class="card-hd"><h3>Próximos cumpleaños</h3><a href="#/cumples">Ver todos</a></div>' + (cumple.slice(0, 6).map(App.cumpleRow).join('') || App.empty('Nadie cumple años en los próximos 30 días.')) + '</div></div>' : '') + (ath && plata ? App.nutriResumen() : '');
      if (ath) App.cumpleBind(el);
      $$('[data-q]', el).forEach(b => b.onclick = () => ({ invite: () => invitar(), pago: () => App.elegirAtleta('¿De quién es el pago?', id => App.abonoForm(id)), deuda: () => App.elegirAtleta('¿A quién le agregas la deuda?', id => App.cargoForm(id)), doc: () => App.go('documentos'), partido: () => App.partidoForm(), sesion: () => App.sesionForm(), inv: () => App.go('inventario'), viaje: () => { App.ui.grupo.tab = 'viajes'; App.go('grupo'); }, plan: () => App.go(App.can('plan', 'e') ? 'plan' : 'plan/informe') })[b.dataset.q]());
    }
  };

  /* Enlace, QR y mensaje para mandar el formulario */
  function invitar() {
    const url = C.Share.registroUrl(); const q = window.qrcode(0, 'M'); q.addData(url); q.make();
    UI.modal({ title: 'Formulario de inscripción', body: '<p class="muted mb">Envía este enlace a las familias o imprime el código para la cancha. Cada ficha llega a “Por aprobar”.</p><div class="qr-box">' + q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }) + '</div><input readonly aria-label="Enlace del formulario" value="' + esc(url) + '">' + (C.HAS_FB ? '' : '<div class="demo-banner mt">Aún es la versión de prueba. Conecta la base de datos antes de enviarlo a las familias.</div>'),
      actions: [{ label: 'Copiar enlace', onClick: () => { C.Share.copy(url, 'Enlace copiado'); return false; } }, { label: 'Abrir formulario', onClick: () => { location.href = 'registro.html'; } }, { label: 'Enviar por WhatsApp', cls: 'btn-wa', onClick: () => C.Share.shareInvite() }] });
  }

  /* Selector de atleta reutilizable */
  App.elegirAtleta = (title, cb, l) => {
    l = (l || App.activos()).sort((a, b) => U.fullName(a).localeCompare(U.fullName(b)));
    UI.modal({ title, body: '<input id="eaQ" class="search" placeholder="Nombre, cédula o representante" aria-label="Buscar atleta"><div id="eaL" class="mt lista-alta"></div>', onOpen(ov, close) {
      const d = () => { const r = l.filter(a => buscar(a, $('#eaQ', ov).value)).slice(0, 40); $('#eaL', ov).innerHTML = r.map(a => '<button type="button" class="fila" data-i="' + a.id + '">' + App.avatar(a) + '<span class="grow"><b>' + esc(U.fullName(a)) + '</b><small>' + esc(App.catName(a.categoria)) + '</small></span></button>').join('') || App.empty('No hay atletas con esa búsqueda.'); $$('[data-i]', ov).forEach(b => b.onclick = () => { close(); cb(b.dataset.i); }); };
      $('#eaQ', ov).oninput = d; d(); $('#eaQ', ov).focus();
    } });
  };

  /* ═══════════════════════ LISTA ═══════════════════════ */
  const ui = App.ui.atletas = { tab: 'activo', q: '', cat: '', nivel: '', perfil: '', saldo: '' };
  App.views.atletas = {
    title: 'Atletas', mod: 'atletas', sub: 'Base de datos de la escuela',
    render(el, args) {
      const edit = App.can('atletas', 'e'), plata = App.can('cobranza'); const a0 = args[0] || '';
      if (a0 === 'pendientes') ui.tab = 'pendiente'; if (a0.startsWith('cat-')) { ui.cat = a0.slice(4); ui.tab = 'activo'; }
      App.setActions((edit ? '<button class="btn btn-wa btn-sm" id="inv">' + ico('wa', 'width:16px') + '<span class="lbl">Enviar formulario</span></button>' : '') + (edit ? '<button class="btn btn-ghost btn-sm" id="csv">' + ico('down', 'width:16px') + '<span class="lbl">Exportar a Excel</span></button><a class="btn btn-primary btn-sm" href="registro.html">' + ico('plus', 'width:16px') + '<span class="lbl">Nuevo atleta</span></a>' : ''));
      if (edit) { $('#inv').onclick = invitar; $('#csv').onclick = () => exportar(filtrados()); }
      el.innerHTML = '<div id="tb"></div><div class="filters"><input class="search" id="fq" placeholder="Buscar por nombre, cédula o representante" aria-label="Buscar" value="' + esc(ui.q) + '"><select id="fc" aria-label="Categoría">' + App.opts(App.catOpts(), ui.cat, 'Todas las categorías') + '</select><select id="fn" aria-label="Grupo">' + App.opts(CFG.NIVELES.map(n => [n.id, n.nombre]), ui.nivel, 'Todos los grupos') + '</select>' +
        (plata ? '<select id="fp" aria-label="Perfil económico">' + App.opts(Object.entries(CFG.PERFILES).map(([k, p]) => [k, p.nombre]), ui.perfil, 'Todos los perfiles') + '</select><select id="fs" aria-label="Saldo">' + App.opts([['debe', 'Con deuda'], ['mora', 'Con pagos vencidos'], ['dia', 'Al día']], ui.saldo, 'Cualquier saldo') + '</select>' : '') + '</div><div id="ls"></div>';
      const bind = (i, k) => { const e = $('#' + i, el); if (e) e.oninput = U.debounce(() => { ui[k] = e.value; draw(); }, 120); }; bind('fq', 'q'); bind('fc', 'cat'); bind('fn', 'nivel'); bind('fp', 'perfil'); bind('fs', 'saldo');
      function filtrados() {
        return App.atletas().filter(a => (ui.tab === 'todos' || (ui.tab === 'inactivo' ? ['inactivo', 'rechazado'].includes(a.estado) : a.estado === ui.tab)) && (!ui.cat || a.categoria === ui.cat) && (!ui.nivel || a.nivel === ui.nivel) && buscar(a, ui.q)).filter(a => {
          if (!plata || (!ui.perfil && !ui.saldo)) return true; const e = App.cuenta(a.id); return (!ui.perfil || e.perfil === ui.perfil) && (!ui.saldo || (ui.saldo === 'debe' ? e.debe > 0 : ui.saldo === 'mora' ? e.mora > 0 : e.debe <= 0));
        }).sort((a, b) => ui.tab === 'pendiente' ? (b.creado || 0) - (a.creado || 0) : U.fullName(a).localeCompare(U.fullName(b)));
      }
      function draw() {
        const all = App.atletas(), n = f => all.filter(f).length;
        $('#tb', el).innerHTML = '<div class="tabs">' + [['activo', 'Activos', n(a => a.estado === 'activo')], ['pendiente', 'Por aprobar', n(a => a.estado === 'pendiente')], ['inactivo', 'Inactivos', n(a => ['inactivo', 'rechazado'].includes(a.estado))], ['todos', 'Todos', all.length]].filter(t => edit || t[0] !== 'pendiente').map(t => '<button data-t="' + t[0] + '" class="' + (ui.tab === t[0] ? 'on' : '') + '">' + t[1] + ' <span class="dim">' + t[2] + '</span></button>').join('') + '</div>';
        $$('[data-t]', el).forEach(b => b.onclick = () => { ui.tab = b.dataset.t; draw(); });
        const l = filtrados();
        $('#ls', el).innerHTML = l.length ? '<div class="card lista">' + l.map(a => { const e = plata && a.estado !== 'pendiente' ? App.cuenta(a.id) : null; return '<a class="fila" href="#/' + (a.estado === 'pendiente' && edit ? 'revisar' : 'atleta') + '/' + a.id + '">' + App.avatar(a) + '<span class="grow"><b>' + esc(U.fullName(a)) + '</b><small>' + esc(C.PDF.docId(a)) + (a.repNombre ? ', representa ' + esc(a.repNombre) : '') + '</small></span><span class="mets">' + App.catBadge(a.categoria) + (a.estado === 'pendiente' ? App.estadoBadge('pendiente') : '<span class="badge">' + esc(nivel(a.nivel)) + '</span>') + (e ? App.perfilBadge(e.perfil) : '') + '</span>' + (e ? '<span class="saldo ' + (e.mora > 0 ? 'mal' : e.debe > 0 ? 'med' : 'bien') + '">' + (e.debe > 0 ? U.money(e.debe) : 'Al día') + '</span>' : a.estado === 'pendiente' && edit ? '<span class="btn btn-primary btn-sm">Revisar</span>' : '') + '</a>'; }).join('') + '</div>' : '<div class="card">' + App.empty(ui.tab === 'pendiente' ? 'No hay fichas por aprobar. Las nuevas inscripciones aparecen aquí.' : 'No hay atletas con esos filtros.') + '</div>';
      }
      draw(); return draw;
    }
  };
  function exportar(l) {
    const plata = App.can('cobranza'), t = k => ({ label: k[1], key: k[0] });
    const cols = [['nombres', 'Nombres'], ['apellidos', 'Apellidos'], ['tipoDoc', 'Tipo doc.'], ['documento', 'Documento'], ['fechaNacimiento', 'Nacimiento'], ['genero', 'Género'], ['nacCiudad', 'Ciudad de nacimiento'], ['nacEstado', 'Estado de nacimiento'], ['nacPais', 'País de nacimiento']].map(t).concat([{ label: 'Categoría', get: a => C.catLabel(a.categoria) }, { label: 'Grupo', get: a => nivel(a.nivel) }], [['dorsal', 'Camiseta'], ['posicion', 'Posición'], ['talla', 'Talla'], ['calzado', 'Calzado'], ['estatura', 'Estatura'], ['peso', 'Peso'], ['casaEstudio', 'Casa de estudio'], ['repNombre', 'Representante'], ['repCedula', 'Cédula rep.'], ['repTelefono', 'Teléfono'], ['telefono', 'WhatsApp del atleta'], ['repEmail', 'Correo'], ['repNacimiento', 'Nacimiento rep.'], ['padreNombre', 'Padre'], ['padreTelefono', 'Teléfono padre'], ['padreNacimiento', 'Nacimiento padre'], ['padreEmail', 'Correo padre'], ['madreNombre', 'Madre'], ['madreTelefono', 'Teléfono madre'], ['madreNacimiento', 'Nacimiento madre'], ['madreEmail', 'Correo madre'], ['municipio', 'Municipio'], ['parroquia', 'Parroquia'], ['direccion', 'Dirección'], ['enfermedad', 'Enfermedad'], ['medicamento', 'Medicamento'], ['seguro', 'Seguro médico'], ['seguroPoliza', 'Póliza'], ['seguroTelefono', 'Teléfono del seguro'], ['estado', 'Estado']].map(t), plata ? [{ label: 'Perfil', get: a => CFG.PERFILES[App.cuenta(a.id).perfil].nombre }, { label: 'Debe (USD)', get: a => String(App.cuenta(a.id).debe).replace('.', ',') }] : []);
    U.downloadText('Atletas_' + CFG.CLUB.sigla + '_' + U.today() + '.csv', U.toCSV(l, cols));
  }

  /* ═══════════════════════ FICHA ═══════════════════════ */
  App.views.atleta = {
    title: 'Ficha del atleta', mod: 'atletas', sub: '',
    render(el, args) {
      const id = args[0]; let tab = args[1] || App.ui.fichaTab || 'datos';
      const edit = App.can('atletas', 'e'), plata = App.can('cobranza'), docs = App.can('documentos');
      const draw = () => {
        const a = App.atleta(id); if (!a) { el.innerHTML = '<div class="card">' + App.empty('No encontramos esta ficha.') + '</div>'; return; }
        const pend = a.estado === 'pendiente', e = plata ? App.cuenta(id) : null;
        const tabs = [['datos', 'Datos']].concat(plata && !pend ? [['cuenta', 'Cuenta']] : [], App.can('torneos') && !pend ? [['torneos', 'Torneos']] : [], docs ? [['documentos', 'Documentos']] : [], App.can('nutricion') && !pend ? [['nutricion', 'Nutrición']] : []);
        if (!tabs.some(t => t[0] === tab)) tab = 'datos';
        el.innerHTML = '<a class="volver" href="#/atletas">Volver a atletas</a><div class="card ficha"><div class="ficha-top">' + App.avatar(a, 'lg') + '<div class="grow"><h3>' + esc(U.fullName(a)) + '</h3>' + App.hermanosHTML(a) + '<div class="row-wrap mt-s">' + App.catBadge(a.categoria) + '<span class="badge">' + esc(nivel(a.nivel)) + '</span>' + (a.dorsal ? '<span class="badge">Camiseta ' + esc(a.dorsal) + '</span>' : '') + App.estadoBadge(a.estado) + (e && !pend ? App.perfilBadge(e.perfil) : '') + '</div></div>' + (e && !pend ? '<div class="debe ' + (e.mora > 0 ? 'mal' : e.debe > 0 ? 'med' : 'bien') + '"><small>' + (e.debe > 0 ? 'Debe' : e.favor > 0 ? 'Saldo a favor' : 'Cuenta') + '</small><b>' + (e.debe > 0 ? U.money(e.debe) : e.favor > 0 ? U.money(e.favor) : 'Al día') + '</b></div>' : '') + '</div><div class="row-wrap mt"><button class="btn btn-urg" data-x="urg">' + ico('tel', 'width:18px') + ' Urgencia</button>' +
          (edit && App.sinFirma(a) ? '<a class="btn btn-ghost" href="#/revisar/' + a.id + '">Revisar y firmar</a>' : '') + (pend && edit ? '<button class="btn btn-primary" data-x="aprobar">Aprobar ingreso</button><button class="btn btn-danger" data-x="rechazar">Rechazar</button>' : '') +
          (plata && !pend && App.can('cobranza', 'e') ? '<button class="btn btn-primary" data-x="pago">Registrar pago</button><button class="btn btn-ghost" data-x="deuda">Agregar deuda</button>' : '') +
          (!pend && App.can('cartas', 'e') ? '<button class="btn btn-ghost" data-x="excusa">Excusa para estudios</button>' : '') + (!pend && App.can('informes', 'e') ? '<a class="btn btn-ghost" href="#/informes/' + a.id + '">Informe del mes</a>' : '') + (edit ? '<button class="btn btn-ghost" data-x="editar">Editar datos</button>' : '') + (a.repTelefono || a.telefono ? '<button class="btn btn-wa" data-x="wa">' + ico('wa', 'width:17px') + ' WhatsApp</button>' : '') + (edit && App.telAtleta(a) && a.repTelefono ? '<button class="btn btn-ghost" data-x="waAt">Escribir al atleta</button>' : '') + '</div></div>' +
          '<div class="tabs mt">' + tabs.map(t => '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div><div id="ft"></div>';
        const box = $('#ft', el);
        ({ datos: () => datos(box, a), cuenta: () => App.pintarCuenta(box, id), torneos: () => App.pintarTorneosDe(box, id), documentos: () => App.pintarDocsDe(box, id), nutricion: () => App.pintarNutricion(box, a) })[tab]();
        $$('[data-t]', el).forEach(b => b.onclick = () => { tab = App.ui.fichaTab = b.dataset.t; draw(); });
        $$('[data-x]', el).forEach(b => b.onclick = () => ({ aprobar: () => aprobar(a), excusa: () => App.nuevaCarta('excusa', [id]), rechazar: () => estado(a, 'rechazado', '¿Rechazar la ficha de '), pago: () => App.abonoForm(id), deuda: () => App.cargoForm(id), editar: () => editar(a), urg: () => App.urgencia(a), waAt: () => U.wa(App.telAtleta(a), 'Hola, ' + a.nombres.split(' ')[0] + '. Te escribimos de *' + CFG.CLUB.nombreCorto + '*. '), wa: () => U.wa(a.repTelefono || a.telefono, 'Hola' + (a.repNombre ? ', ' + a.repNombre.split(' ')[0] : '') + '. Le escribimos de ' + CFG.CLUB.nombreCorto + ' por ' + U.fullName(a) + '. ') })[b.dataset.x]());
      };
      draw(); return draw;
    }
  };
  async function estado(a, st, q) { if (!await UI.confirm(q + U.fullName(a) + '?', { danger: st !== 'activo', ok: st === 'activo' ? 'Reactivar' : st === 'inactivo' ? 'Inactivar' : 'Rechazar' })) return; await C.db.update('atletas/' + a.id, { estado: st }); App.audit('Cambió estado a ' + st, U.fullName(a)); UI.toast('Listo'); }
  function datos(box, a) {
    const g = (t, r) => '<div class="card"><div class="card-hd"><h3>' + t + '</h3></div><dl class="datos">' + r.filter(x => x[1]).map(x => '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>').join('') + '</dl></div>';
    const per = p => [a[p + 'Nombre'], a[p + 'Cedula'] && 'C.I. ' + U.num(a[p + 'Cedula']), a[p + 'Telefono'], a[p + 'Nacimiento'] && 'nació el ' + U.fdate(a[p + 'Nacimiento']), a[p + 'Email']].filter(Boolean).join(', ');
    const adj = (S.data.adjuntos || {})[a.id] || {}, pg = adj.pago;
    box.innerHTML = (pg && a.estado === 'pendiente' ? '<div class="card aviso"><b>La familia reportó un pago de inscripción</b><p>' + esc([pg.monto, pg.metodo, U.fdate(pg.fecha), pg.referencia && 'ref. ' + pg.referencia].filter(Boolean).join(', ')) + '. Verifícalo y regístralo al aprobar.</p>' + (pg.comprobante ? '<img src="' + pg.comprobante + '" alt="Comprobante de pago" class="compr">' : '') + '</div>' : '') +
      '<div class="grid g2">' + g('Datos personales', [['Documento', C.PDF.docId(a)], ['Nacimiento', U.fdate(a.fechaNacimiento) + ' (' + U.age(a.fechaNacimiento) + ' años)'], ['Lugar', a.lugarNacimiento], ['Género', a.genero], ['Dirección', a.direccion], ['Municipio y parroquia', [a.municipio, a.parroquia].filter(Boolean).join(', ')], ['Casa de estudio', [a.casaEstudio, a.anioEstudio].filter(Boolean).join(', ')]]) +
      g('Familia', [['Representante', a.repNombre], ['Cédula', a.repCedula && U.num(a.repCedula)], ['Parentesco', a.repParentesco], ['WhatsApp', a.repTelefono], ['WhatsApp del atleta', App.can('atletas', 'e') && App.telAtleta(a) && a.telefono + (a.telefonoAutorizado ? ', autorizado por ' + (a.repNombre || 'su representante') : '')], ['Correo', a.repEmail], ['Nacimiento', a.repNacimiento && U.fdate(a.repNacimiento)], ['Madre', per('madre')], ['Padre', per('padre')], ['Autorizado para retirarlo', per('aut')], ['En emergencia', [a.emergenciaNombre, a.emergenciaTelefono, a.emergenciaParentesco].filter(Boolean).join(', ')]]) +
      g('Deportivo', [['Posición', [a.posicion, a.posicion2].filter(Boolean).join(' / ')], ['Pierna hábil', a.pieHabil], ['Compite en', (a.competencias || []).map(k => (CFG.TIPOS_TORNEO.find(t => t.id === k) || {}).nombre).filter(Boolean).join(', ')], ['Camiseta', a.dorsal], ['Entrenador', a.entrenador], ['Club anterior', a.clubAnterior], ['Talla y calzado', [a.talla, a.calzado].filter(Boolean).join(' / ')], ['Estatura y peso', [a.estatura && a.estatura + ' cm', a.peso && a.peso + ' kg'].filter(Boolean).join(', ')], ['Otras actividades', (a.actividades || []).map(x => [x.detalle, x.dias, x.horas].filter(Boolean).join(' ')).join('; ')], ['Observaciones', a.notas]]) +
      g('Salud', [['Grupo sanguíneo', a.sangre], ['Enfermedad', a.enfermedad], ['Medicamento', a.medicamento || 'No indicado'], ['Alergias', a.alergias || 'No indicado'], ['Seguro médico', a.seguro || (a.tieneSeguro === 'no' ? 'No tiene' : '')], ['Póliza', a.seguroPoliza], ['Emergencias del seguro', a.seguroTelefono && U.telVer(a.seguroTelefono) + (a.seguroCanal ? ' (' + a.seguroCanal + ')' : '')]]) + '</div>' +
      '<p class="muted mt">Ficha ' + esc(a.radicado || 'sin radicado') + ', recibida el ' + U.fdatetime(a.creado) + (App.can('atletas', 'e') && ['activo', 'inactivo', 'rechazado'].includes(a.estado) ? '. <button class="lnk" id="est">' + (a.estado === 'activo' ? 'Inactivar atleta' : 'Reactivar atleta') + '</button>' : '') + (App.can('usuarios', 'e') && a.estado === 'activo' ? ' <button class="lnk" id="acc">Crear acceso para la familia</button>' : '') + '</p>';
    if ($('#est', box)) $('#est', box).onclick = () => a.estado === 'activo' ? estado(a, 'inactivo', '¿Inactivar a ') : estado(a, 'activo', '¿Reactivar a ');
    if ($('#acc', box)) $('#acc', box).onclick = () => App.accesoFamilia(a);
  }

  const camposDep = a => [
    { k: 'categoria', l: 'Categoría', t: 'select', opts: App.catOpts(), ph: false, req: true, help: a.fechaNacimiento ? 'Nació en ' + a.fechaNacimiento.slice(0, 4) : '' }, { k: 'nivel', l: 'Grupo', t: 'select', opts: CFG.NIVELES.map(n => [n.id, n.nombre]), req: true },
    { k: 'dorsal', l: 'Número de camiseta', im: 'numeric' }, { k: 'entrenador', l: 'Entrenador(a)' }];
  function editar(a) {
    const T = (k, l, x) => Object.assign({ k, l }, x);
    UI.modal({ title: 'Editar a ' + U.fullName(a), size: 'lg', body: UI.formHTML([T('nombres', 'Nombres', { req: true }), T('apellidos', 'Apellidos', { req: true }), T('fechaNacimiento', 'Fecha de nacimiento', { t: 'date', req: true }), T('genero', 'Género', { t: 'select', opts: ['Masculino', 'Femenino'] })].concat(camposDep(a), [T('posicion', 'Posición', { t: 'select', opts: CAT.POSICIONES }), T('talla', 'Talla de uniforme', { t: 'select', opts: CAT.TALLAS }), T('calzado', 'Calzado'), T('estatura', 'Estatura (cm)'), T('peso', 'Peso (kg)'), T('repNombre', 'Representante'), T('repCedula', 'Cédula del representante'), T('repTelefono', 'WhatsApp del representante', { t: 'tel' }), T('repEmail', 'Correo del representante', { t: 'email' }), T('repNacimiento', 'Nacimiento del representante', { t: 'date' }), T('padreNacimiento', 'Nacimiento del padre', { t: 'date' }), T('padreEmail', 'Correo del padre', { t: 'email' }), T('madreNacimiento', 'Nacimiento de la madre', { t: 'date' }), T('madreEmail', 'Correo de la madre', { t: 'email' }), T('telefono', 'WhatsApp del atleta', { t: 'tel' }), T('telefonoAutorizado', 'Permiso', { t: 'check', text: 'El representante autorizó escribirle al atleta' }), T('emergenciaNombre', 'Contacto de emergencia'), T('emergenciaTelefono', 'Teléfono de emergencia', { t: 'tel' }), T('direccion', 'Dirección', { full: true }), T('casaEstudio', 'Casa de estudio'), T('anioEstudio', 'Año o semestre'), T('enfermedad', 'Enfermedad'), T('medicamento', 'Medicamento'), T('alergias', 'Alergias'), T('sangre', 'Grupo sanguíneo', { t: 'select', opts: CAT.SANGRE }), T('seguro', 'Seguro médico', { ph: 'Nombre de la aseguradora' }), T('seguroPoliza', 'Póliza o carnet del seguro'), T('seguroTelefono', 'Teléfono de emergencias del seguro', { t: 'tel' }), T('seguroCanal', 'Cómo atiende el seguro', { t: 'select', opts: CAT.CANAL }), T('notas', 'Observaciones del club', { t: 'textarea', full: true })]), a),
      actions: [{ label: 'Cancelar' }, { label: 'Guardar cambios', cls: 'btn-primary', onClick: async ov => { if (!UI.validate(ov)) return false; const d = UI.readForm(ov); if (d.telefono && !d.telefonoAutorizado && U.age(d.fechaNacimiento) < 18) { UI.toast('Es menor de edad: marca el permiso del representante o deja vacío su WhatsApp', 'warn', 6000); return false; } if (!d.telefono) d.telefonoAutorizado = null; if (d.seguro) d.tieneSeguro = 'si'; Object.keys(d).forEach(k => { if (d[k] === '') d[k] = null; }); d.repCedula = d.repCedula ? U.onlyDigits(d.repCedula) : null; const cambio = Object.keys(d).some(k => String(d[k] == null || d[k] === false ? '' : d[k]) !== String(a[k] == null || a[k] === false ? '' : a[k])); await C.db.update('atletas/' + a.id, d); const firmada = cambio && ((S.data.adjuntos || {})[a.id] || {}).firmaClub; if (firmada) await C.db.set('adjuntos/' + a.id + '/firmaClub', null); App.audit('Editó atleta', U.fullName(a)); UI.toast(firmada ? 'Cambios guardados. La ficha volvió a “Por firmar”' : 'Cambios guardados'); } }] });
  }

  /* ═══════════════════════ APROBAR ═══════════════════════
     En un solo paso: grupo, perfil económico, inscripción, deudas que ya traía y pago reportado */
  App.datosDe = datos; App.editarAtleta = editar; App.aprobar = aprobar;
  function aprobar(a, luego) {
    const cfg = App.cfg(), adj = (S.data.adjuntos || {})[a.id] || {}, pg = adj.pago; let perfil = 'regular';
    const insc = () => U.r2((+cfg.inscripcion || 0) * CFG.PERFILES[perfil].paga.inscripcion);
    const d0 = Object.assign({}, a, { nivel: CFG.NIVELES.some(n => n.id === a.nivel) ? a.nivel : U.age(a.fechaNacimiento) < 9 ? 'formativa' : 'desarrollo' });
    UI.modal({
      title: 'Aprobar a ' + U.fullName(a), size: 'lg',
      body: '<h4 class="sub-t">Ubicación en el club</h4><div id="ap1">' + UI.formHTML(camposDep(a), d0) + '</div><h4 class="sub-t">Perfil económico</h4><div class="perfiles">' + Object.entries(CFG.PERFILES).map(([k, p]) => '<label class="perfil"><input type="radio" name="perfil" value="' + k + '"' + (k === perfil ? ' checked' : '') + '><span><b>' + p.nombre + '</b>' + p.desc + '</span></label>').join('') + '</div><div class="field mt hidden" id="ayF"><label>Ayuda que recibe</label><input id="ayuda" placeholder="Ej: uniforme, transporte, hidratación"></div>' +
        '<h4 class="sub-t">Inscripción ' + CFG.TEMPORADA + '</h4><div class="form-grid"><div class="field"><label>Valor a cobrar (USD)</label><input id="insc" type="number" min="0" step="0.01"></div><div class="field"><label>Vence</label><input id="inscV" type="date" value="' + U.today() + '"></div></div>' +
        '<h4 class="sub-t">Deudas pendientes que ya trae</h4><p class="muted">Mensualidades, torneos o uniformes de antes de usar la plataforma.</p><div id="deu"></div><button type="button" class="btn btn-ghost btn-sm mt-s" id="mas">Agregar deuda</button>' +
        (pg ? '<h4 class="sub-t">Pago reportado por la familia</h4><p class="muted">' + esc([pg.monto, pg.metodo, U.fdate(pg.fecha), pg.referencia && 'ref. ' + pg.referencia].filter(Boolean).join(', ')) + '</p><label class="check"><input type="checkbox" id="pgOk"><span>Ya verifiqué que el pago llegó</span></label><div class="field mt-s hidden" id="pgF"><label>Monto recibido en USD</label><input id="pgM" type="number" min="0" step="0.01"></div>' : '') + '<h4 class="sub-t">Tu firma por el club</h4><div id="fcB"></div>',
      onOpen(ov) {
        ov._firma = App.firmaBox($('#fcB', ov));
        const upd = () => { $('#insc', ov).value = insc(); $('#ayF', ov).classList.toggle('hidden', perfil !== 'becado'); }; upd();
        $$('[name=perfil]', ov).forEach(r => r.onchange = () => { perfil = r.value; upd(); });
        const add = () => { const r = document.createElement('div'); r.className = 'deu-row'; r.innerHTML = '<input aria-label="Concepto" placeholder="Ej: mensualidad de octubre" data-c><input aria-label="Monto en USD" type="number" min="0" step="0.01" placeholder="USD" data-m><button type="button" class="icon-btn" aria-label="Quitar">✕</button>'; $('button', r).onclick = () => r.remove(); $('#deu', ov).appendChild(r); };
        $('#mas', ov).onclick = add; if (pg) $('#pgOk', ov).onchange = e => $('#pgF', ov).classList.toggle('hidden', !e.target.checked);
      },
      actions: [{ label: 'Cancelar' }, { label: 'Aprobar y firmar', cls: 'btn-primary', onClick: async ov => {
        if (!UI.validate($('#ap1', ov))) return false;
        const d = UI.readForm($('#ap1', ov)), now = Date.now(), hoy = U.today(), por = S.me.nombre; const cargos = {}; let mal = false;
        const ins = +$('#insc', ov).value || 0;
        if (ins > 0) cargos['insc-' + CFG.TEMPORADA] = { tipo: 'inscripcion', concepto: 'Inscripción ' + CFG.TEMPORADA, monto: U.r2(ins), fecha: hoy, vence: $('#inscV', ov).value || hoy, creado: now, por };
        $$('.deu-row', ov).forEach((r, i) => { const c = $('[data-c]', r).value.trim(), m = +$('[data-m]', r).value; if (!c && !m) return; if (!c || !(m > 0)) { mal = true; return; } cargos[U.uid('c') + i] = { tipo: 'deuda', concepto: c, monto: U.r2(m), fecha: hoy, vence: hoy, creado: now + i, por }; });
        if (mal) { UI.toast('Cada deuda necesita concepto y monto', 'warn'); return false; }
        const pago = pg && $('#pgOk', ov).checked, pm = pago ? U.r2($('#pgM', ov).value) : 0; if (pago && !(pm > 0)) { UI.toast('Escribe el monto recibido en USD', 'warn'); return false; }
        const up = { ['cuentas/' + a.id + '/perfil']: { tipo: perfil, ayuda: perfil === 'becado' ? $('#ayuda', ov).value.trim() || null : null, desde: hoy } };
        Object.entries(cargos).forEach(([k, v]) => { up['cuentas/' + a.id + '/cargos/' + k] = v; });
        Object.entries({ categoria: d.categoria, nivel: d.nivel, dorsal: d.dorsal || null, entrenador: d.entrenador || null, estado: 'activo', aprobadoEn: now, aprobadoPor: por }).forEach(([k, v]) => { up['atletas/' + a.id + '/' + k] = v; });
        const fc = ov._firma.valor(); if (!fc) return false; Object.assign(up, App.firmaDatos(a.id, fc));
        await C.db.update('', up);
        if (pago) await App.guardarAbono(a.id, { monto: pm, fecha: pg.fecha || hoy, metodo: pg.metodo, referencia: pg.referencia || null, detalle: 'Inscripción ' + CFG.TEMPORADA, aplica: ins > 0 ? { ['insc-' + CFG.TEMPORADA]: Math.min(pm, ins) } : null });
        App.audit('Aprobó atleta', U.fullName(a)); ui.tab = 'activo'; UI.toast(U.fullName(a) + ' ya es atleta activo y su ficha quedó firmada'); if (luego) luego();
      } }]
    });
  }
})();
