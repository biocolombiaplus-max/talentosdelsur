/* ==========================================================================
   Patrocinadores y beneficios
   Familias: banner en el inicio, aviso en las demás pantallas, sección con cada
   beneficio y un pase para mostrar en el negocio.
   Administración: agregar, editar, vigencias y aportes (los aportes son privados).
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C, App = window.App, S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const NIV = CFG.NIVELES_PATROCINIO, nivel = id => NIV.find(n => n.id === id) || NIV[NIV.length - 1];
  const familia = () => S.rol === 'representante', edita = () => App.can('patrocinadores', 'e');
  const vence = p => !!p.hasta && p.hasta < U.today(), empieza = p => !!p.desde && p.desde > U.today(), visible = p => p.activo && !vence(p) && !empieza(p);
  const orden = l => l.sort((a, b) => NIV.indexOf(nivel(a.nivel)) - NIV.indexOf(nivel(b.nivel)) || String(a.nombre).localeCompare(String(b.nombre)));
  App.patrocinadores = () => orden(App.list('patrocinadores').filter(visible));

  /* Beneficios que esta persona todavía no ha visto */
  const llave = () => CFG.ID + '_pat_' + ((S.user && (S.user.uid || S.user.email)) || S.rol);
  const vistos = () => { try { return JSON.parse(localStorage.getItem(llave())) || []; } catch (e) { return []; } };
  const huella = p => p.id + '|' + (p.titular || p.beneficio || '');
  App.beneficiosNuevos = () => { if (edita()) return 0; const v = vistos(); return App.patrocinadores().filter(p => !v.includes(huella(p))).length; };
  const marcar = () => localStorage.setItem(llave(), JSON.stringify(App.patrocinadores().map(huella)));

  const color = p => /^#[0-9a-f]{6}$/i.test(p.colorMarca || '') ? p.colorMarca : '#d90b1c';
  const frase = p => p.titular || p.beneficio || p.nombre;
  const logo = p => '<span class="pt-logo">' + (p.logo ? '<img src="' + esc(p.logo) + '" alt="' + esc(p.nombre) + '">' : '<b>' + esc(p.nombre) + '</b>') + '</span>';
  const enlace = u => { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; try { return new URL(u).href; } catch (e) { return ''; } };
  const insta = u => String(u || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  const pedir = p => 'Hola. Mi familia es parte de *' + CFG.CLUB.nombreCorto + '* y queremos usar el beneficio de *' + p.nombre + '*: ' + (p.beneficio || frase(p)) + '\n\n¿Cómo lo aprovechamos?';

  /* ── Banner ── */
  const tarjeta = (p, nuevo) => '<button type="button" class="pt-card" data-pat="' + esc(p.id) + '" style="--m:' + color(p) + '"><span class="pt-r1"><em>' + esc(nivel(p.nivel).nombre) + (nuevo ? '<i>Nuevo</i>' : '') + '</em>' + logo(p) + '</span><strong>' + esc(frase(p)) + '</strong><span class="pt-r3"><small>' + esc(p.nombre) + '</small><span class="pt-go">Ver beneficio</span></span></button>';
  let reloj = null;
  App.patBanner = () => {
    const l = App.patrocinadores(); if (!l.length) return ''; const v = vistos(), n = App.beneficiosNuevos();
    return '<section class="pt-ban mt" aria-label="Beneficios de los patrocinadores"><div class="pt-hd"><div><h3>Beneficios para tu familia</h3><span>' + (n ? (n === 1 ? 'Tienes 1 beneficio nuevo' : 'Tienes ' + n + ' beneficios nuevos') : 'Gracias a los patrocinadores del club') + '</span></div><a href="#/patrocinadores">Ver todos</a></div><div class="pt-car">' + l.map(p => tarjeta(p, !v.includes(huella(p)))).join('') + '</div>' + (l.length > 1 ? '<div class="pt-dots">' + l.map((p, i) => '<button type="button" aria-label="Ver ' + esc(p.nombre) + '" class="' + (i ? '' : 'on') + '"></button>').join('') + '</div>' : '') + '</section>';
  };
  App.patBind = el => {
    $$('[data-pat]', el).forEach(b => b.onclick = () => abrir(b.dataset.pat));
    clearInterval(reloj); const car = $('.pt-car', el), dots = $$('.pt-dots button', el); if (!car || !dots.length) return;
    let toco = false; const paso = () => car.children[1].offsetLeft - car.children[0].offsetLeft, pos = () => Math.min(dots.length - 1, Math.round(car.scrollLeft / paso()));
    car.onscroll = () => { const i = pos(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
    const ir = i => car.scrollTo({ left: i * paso(), behavior: 'smooth' });
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(e => car.addEventListener(e, () => { toco = true; }, { passive: true }));
    dots.forEach((d, i) => d.onclick = () => { toco = true; ir(i); });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    reloj = setInterval(() => { if (!car.isConnected || toco) return clearInterval(reloj); if (!document.hidden && !$('.modal-ov')) ir((pos() + 1) % dots.length); }, 5000);
  };

  /* Aviso al final de las demás pantallas de la familia y del equipo técnico. Cada pantalla muestra uno distinto. */
  App.patPie = id => {
    let b = $('#patPie'); if (!b) { b = document.createElement('div'); b.id = 'patPie'; $('#view').after(b); }
    const l = edita() || ['inicio', 'patrocinadores'].includes(id) ? [] : App.patrocinadores(); if (!l.length) { b.innerHTML = ''; return; }
    const p = l[[...id].reduce((t, c) => t + c.charCodeAt(0), 0) % l.length];
    b.innerHTML = '<button type="button" class="pt-pie" data-pat="' + esc(p.id) + '" style="--m:' + color(p) + '">' + logo(p) + '<span><b>' + esc(frase(p)) + '</b><small>' + esc(p.nombre) + ', patrocinador del club</small></span><span class="pt-go">Ver</span></button>';
    $('button', b).onclick = () => abrir(p.id);
  };

  /* ── Detalle y pase ── */
  function abrir(id) {
    const p = App.patrocinadores().find(x => x.id === id) || (edita() && App.list('patrocinadores').find(x => x.id === id)); if (!p) return UI.toast('Este beneficio ya no está disponible', 'warn');
    const ig = insta(p.instagram), web = enlace(p.web), hijos = familia() ? App.activos() : [], lk = [];
    if (p.direccion) lk.push('<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.nombre + ' ' + p.direccion) + '">' + ico('pin') + '<span>' + esc(p.direccion) + '</span></a>');
    if (ig) lk.push('<a target="_blank" rel="noopener" href="https://www.instagram.com/' + encodeURIComponent(ig) + '/">' + ico('star') + '<span>Instagram: @' + esc(ig) + '</span></a>');
    if (web) lk.push('<a target="_blank" rel="noopener" href="' + esc(web) + '">' + ico('home') + '<span>' + esc(web.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</span></a>');
    let t;
    UI.modal({ title: p.nombre, size: 'sm', body: '<div class="pt-det" style="--m:' + color(p) + '">' + logo(p) + '<strong>' + esc(frase(p)) + '</strong></div>' +
        (p.beneficio && p.beneficio !== frase(p) ? '<p class="pt-txt">' + esc(p.beneficio) + '</p>' : '') + (p.condiciones ? '<p class="muted">Condiciones: ' + esc(p.condiciones) + '</p>' : '') + (p.hasta ? '<p class="muted">Válido hasta el ' + U.fdate(p.hasta) + '</p>' : '') +
        (hijos.length ? '<div class="pt-pase"><small>Muestra este pase en el negocio</small><img src="assets/escudo-256.png" alt=""><b>' + esc(S.me.nombre) + '</b><span>Familia de ' + esc(hijos.map(a => a.nombres.split(' ')[0]).join(' y ')) + '. Temporada ' + CFG.TEMPORADA + '</span><time></time></div>' : '') +
        (p.descripcion ? '<p class="pt-txt">' + esc(p.descripcion) + '</p>' : '') + (lk.length ? '<div class="pt-lk">' + lk.join('') + '</div>' : ''),
      onOpen(ov) { const h = $('time', ov); if (!h) return; const f = () => { if (!h.isConnected) return clearInterval(t); h.textContent = new Date().toLocaleString(CFG.LOCALE, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit' }); }; f(); t = setInterval(f, 1000); },
      actions: [{ label: 'Cerrar' }].concat(p.whatsapp ? [{ label: 'Pedir por WhatsApp', cls: 'btn-wa', onClick: () => { U.wa(p.whatsapp, pedir(p)); return false; } }] : []) });
  }

  /* ── Sección ── */
  let filtro = '', previa = false;
  App.views.patrocinadores = {
    title: 'Patrocinadores', mod: 'patrocinadores', sub: () => edita() ? 'Marcas que apoyan al club y lo que ofrecen' : 'Beneficios por ser parte del club',
    render(el) {
      const draw = () => {
        const adm = edita() && !previa;
        App.setActions(edita() ? '<button class="btn btn-primary btn-sm" id="ptN">' + ico('plus', 'width:16px') + '<span class="lbl">Nuevo patrocinador</span></button>' : '');
        if ($('#ptN')) $('#ptN').onclick = () => form();
        if (adm) admin(el); else publico(el);
        if (edita()) { el.insertAdjacentHTML('afterbegin', '<div class="pt-modo"><span class="muted">' + (previa ? 'Así lo ven las familias' : '') + '</span><button class="btn btn-ghost btn-sm" id="ptV">' + (previa ? 'Volver a administrar' : 'Ver como familia') + '</button></div>'); $('#ptV', el).onclick = () => { previa = !previa; draw(); }; }
      };
      draw(); return draw;
    }
  };
  function publico(el) {
    const l = App.patrocinadores(), v = vistos(), sec = [...new Set(l.map(p => p.sector).filter(Boolean))]; if (!sec.includes(filtro)) filtro = '';
    const r = l.filter(p => !filtro || p.sector === filtro);
    el.innerHTML = '<div class="pt-top"><h3>Apoyan a nuestros atletas y te dan beneficios</h3><p>Abre un beneficio y muestra tu pase en el negocio, o pídelo por WhatsApp. Cada compra ayuda a que sigan apoyando al club.</p></div>' +
      (sec.length > 1 ? '<div class="pt-chips" role="group" aria-label="Filtrar">' + [''].concat(sec).map(s => '<button type="button" data-f="' + esc(s) + '" class="' + (s === filtro ? 'on' : '') + '">' + esc(s || 'Todos') + '</button>').join('') + '</div>' : '') +
      (r.length ? '<div class="pt-grid">' + r.map((p, i) => tarjeta(p, !v.includes(huella(p))).replace('pt-card"', 'pt-card' + (!i && !filtro ? ' xl' : '') + '"')).join('') + '</div>' : '<div class="card">' + App.empty('Pronto anunciaremos los patrocinadores del club.') + '</div>') +
      '<button type="button" class="pt-cta" id="ptQ"><span><b>¿Tienes un negocio?</b>Patrocina al club y llega a todas nuestras familias.</span><span class="pt-go">Escribir al club</span></button>';
    $$('[data-pat]', el).forEach(b => b.onclick = () => abrir(b.dataset.pat)); $$('[data-f]', el).forEach(b => b.onclick = () => { filtro = b.dataset.f; App.refresh ? App.refresh() : publico(el); });
    $('#ptQ', el).onclick = () => U.wa(App.cfg().whatsappAdmin, 'Hola. Tengo un negocio y me interesa patrocinar a *' + CFG.CLUB.nombre + '*. ¿Me dan información?');
    if (!edita()) App.vioBeneficios = marcar;
  }
  const invitacion = () => 'Hola. Le escribimos de *' + CFG.CLUB.nombre + '*.\n\nQueremos invitar a su negocio a ser patrocinador del club en la temporada ' + CFG.TEMPORADA + '. Su marca aparece en la aplicación que usan nuestras familias, con su logo, el beneficio que usted elija ofrecer y su WhatsApp para recibir clientes.\n\n¿Le gustaría que conversemos?';
  function admin(el) {
    const l = orden(App.list('patrocinadores')), pr = App.priv().patrocinios || {}, vis = l.filter(visible), lim = new Date(); lim.setDate(lim.getDate() + 30);
    const tope = U.ymd ? U.ymd(lim) : lim.toLocaleDateString('en-CA'), pronto = vis.filter(p => p.hasta && p.hasta <= tope), aporte = vis.reduce((t, p) => t + (+(pr[p.id] || {}).aporte || 0), 0);
    el.innerHTML = '<div class="grid g3">' + App.kpi('Visibles en la app', vis.length, l.length - vis.length ? (l.length - vis.length) + ' ocultos o vencidos' : 'Todos al día', 'star', '#c40a1a') + App.kpi('Aportes acordados', U.money(aporte), 'De los patrocinadores visibles', 'wallet', '#0f7031') + App.kpi('Vencen en 30 días', pronto.length, pronto.length ? esc(pronto.map(p => p.nombre).join(', ')) : 'Ninguno por renovar', 'clock', '#8a6d00') + '</div>' +
      (l.length ? NIV.map(n => { const g = l.filter(p => nivel(p.nivel) === n); return g.length ? '<div class="card mt"><div class="card-hd"><h3>' + esc(n.nombre) + '</h3></div>' + g.map(p => '<button type="button" class="fila pt-fila" data-ed="' + esc(p.id) + '">' + logo(p) + '<span class="grow"><b>' + esc(p.nombre) + '</b><small>' + esc(frase(p)) + '</small></span><span class="badge ' + (visible(p) ? 'b-green">' + (p.hasta ? 'Hasta ' + U.fdate(p.hasta) : 'Visible') : vence(p) ? 'b-red">Venció' : p.activo ? 'b-gold">Empieza ' + U.fdate(p.desde) : '">Oculto') + '</span></button>').join('') + '</div>' : ''; }).join('') : '<div class="card mt">' + App.empty('Aún no hay patrocinadores. Agrega el primero y las familias lo verán en su inicio.') + '</div>') +
      '<div class="card mt pt-inv"><div class="grow"><h3>Consigue más patrocinadores</h3><p class="muted">Envía una invitación lista a los negocios de la zona.</p></div><button class="btn btn-wa" id="ptI">' + ico('wa', 'width:17px') + ' Invitar un negocio</button></div>';
    $$('[data-ed]', el).forEach(b => b.onclick = () => form(Object.assign({ id: b.dataset.ed }, S.data.patrocinadores[b.dataset.ed]))); $('#ptI', el).onclick = () => U.wa('', invitacion());
  }

  /* ── Agregar o editar ── */
  function form(p) {
    const nuevo = !p; p = Object.assign({ nivel: 'aliado', activo: true, colorMarca: '#d90b1c', desde: U.today() }, p, nuevo ? {} : (App.priv().patrocinios || {})[p.id]); let lg = p.logo || '';
    UI.modal({ title: nuevo ? 'Nuevo patrocinador' : 'Editar ' + p.nombre, size: 'lg',
      body: '<div class="pt-sub"><label class="btn btn-ghost"><input type="file" accept="image/*" hidden id="ptL">Subir logo</label><div id="ptP"></div></div>' + UI.formHTML([
        { k: 'nombre', l: 'Nombre del negocio', req: true }, { k: 'nivel', l: 'Nivel', t: 'select', opts: NIV.map(n => [n.id, n.nombre]), ph: false, req: true },
        { k: 'titular', l: 'Beneficio en pocas palabras', req: true, full: true, ph: 'Ej: 2×1 en bebidas los sábados', help: 'Es la frase grande que ve la familia.' },
        { k: 'beneficio', l: 'Cómo funciona el beneficio', t: 'textarea', rows: 2, full: true, ph: 'Ej: 2×1 en todas las bebidas al mostrar el pase del club' }, { k: 'condiciones', l: 'Condiciones', full: true, ph: 'Ej: no acumulable con otras promociones' },
        { k: 'sector', l: 'Tipo de negocio', ph: 'Ej: Comida, Salud, Deportes' }, { k: 'colorMarca', l: 'Color de la marca', t: 'color' }, { k: 'whatsapp', l: 'WhatsApp del negocio', t: 'tel' }, { k: 'direccion', l: 'Dirección' }, { k: 'instagram', l: 'Instagram', ph: '@negocio' }, { k: 'web', l: 'Página web' },
        { k: 'descripcion', l: 'Sobre el negocio', t: 'textarea', rows: 2, full: true }, { k: 'desde', l: 'Se muestra desde', t: 'date' }, { k: 'hasta', l: 'Se muestra hasta', t: 'date', help: 'Al pasar esa fecha se oculta. Vacío: sin vencimiento.' }, { k: 'activo', l: 'Visible', t: 'check', text: 'Mostrar a las familias', full: true }], p) +
        '<h4 class="sub-t">Acuerdo con el club</h4><p class="muted mb">Solo lo ve la administración.</p>' + UI.formHTML([{ k: 'aporte', l: 'Aporte en USD', t: 'number', min: 0, step: '0.01' }, { k: 'contacto', l: 'Persona de contacto' }, { k: 'acuerdo', l: 'Lo que el club ofrece a cambio', t: 'textarea', rows: 2, full: true, ph: 'Ej: logo en el uniforme, pendón en la cancha' }], p),
      onOpen(ov) {
        const pinta = () => { const d = UI.readForm(ov); $('#ptP', ov).innerHTML = tarjeta({ id: '', nombre: d.nombre || 'Nombre del negocio', titular: d.titular || 'Aquí va el beneficio', nivel: d.nivel, colorMarca: d.colorMarca, logo: lg }); $('#ptP button', ov).tabIndex = -1; }; pinta();
        ov.addEventListener('input', pinta); $('#ptL', ov).onchange = async e => { try { lg = await U.compressImage(e.target.files[0], 420, 'image/png'); pinta(); } catch (x) { UI.toast('No se pudo leer la imagen. Prueba con otra.', 'err'); } };
      },
      actions: [{ label: 'Cancelar' }].concat(nuevo ? [] : [{ label: 'Eliminar', cls: 'btn-danger', onClick: async () => { if (!await UI.confirm('¿Eliminar a ' + p.nombre + '? Si solo quieres dejar de mostrarlo, quita “Mostrar a las familias”.', { danger: true, ok: 'Eliminar' })) return false; await C.db.update('', { ['patrocinadores/' + p.id]: null, ['config/privado/patrocinios/' + p.id]: null }); App.audit('Eliminó patrocinador', p.nombre); UI.toast('Patrocinador eliminado'); } }], [{ label: 'Guardar', cls: 'btn-primary', onClick: async ov => {
        if (!UI.validate(ov)) return false; const d = UI.readForm(ov); if (d.desde && d.hasta && d.hasta < d.desde) { UI.toast('La fecha final va después de la inicial', 'warn'); return false; }
        const priv = {}; ['aporte', 'contacto', 'acuerdo'].forEach(k => { if (d[k] !== '' && d[k] != null) priv[k] = d[k]; delete d[k]; }); Object.keys(d).forEach(k => { if (d[k] === '') delete d[k]; });
        if (lg) d.logo = lg; d.creado = p.creado || Date.now(); const id = p.id || U.uid('pat');
        await C.db.update('', { ['patrocinadores/' + id]: d, ['config/privado/patrocinios/' + id]: Object.keys(priv).length ? priv : null });
        App.audit(nuevo ? 'Agregó patrocinador' : 'Editó patrocinador', d.nombre); UI.toast('Patrocinador guardado');
      } }]) });
  }

  /* Al cambiar los datos se refresca el aviso; los “nuevos” se marcan vistos al salir de la sección */
  App.hooks = (App.hooks || []).concat(() => App.patPie(App.current));
  App.alNavegar = id => { if (App.vioBeneficios && id !== 'patrocinadores') { App.vioBeneficios(); App.vioBeneficios = null; } App.patPie(id); };
})();
