/* ==========================================================================
   Cumpleaños: sección, aviso al entrar y mensaje de WhatsApp listo para enviar.
   La administración ve atletas, padres, madres y representantes.
   Coordinador deportivo y entrenadores ven solo a los atletas.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C, App = window.App, S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const edita = () => App.can('atletas', 'e'), pila = n => String(n).split(' ')[0];
  const une = l => l.join(', ').replace(/, ([^,]*)$/, ' y $1');

  /* El número del atleta solo se usa si es mayor de edad o si su representante lo autorizó */
  App.telAtleta = a => a.telefono && (a.telefonoAutorizado || U.age(a.fechaNacimiento) >= 18) ? a.telefono : '';

  /* Próximos cumpleaños en orden. Los hermanos no repiten a sus padres. */
  App.cumples = dias => {
    const h = U.parseDate(U.today()), ya = {}, out = [], adm = edita();
    const add = (o, f) => {
      const n = U.parseDate(f); if (!n || isNaN(n) || !o.nombre) return;
      let d = new Date(h.getFullYear(), n.getMonth(), n.getDate()); if (d < h) d = new Date(h.getFullYear() + 1, n.getMonth(), n.getDate());
      const faltan = Math.round((d - h) / 864e5); if (faltan > dias) return;
      const k = o.key || o.nombre.toLowerCase() + f; if (ya[k]) { if (o.hijo && !ya[k].hijos.includes(o.hijo)) ya[k].hijos.push(o.hijo); return; }
      ya[k] = Object.assign(o, { faltan, dia: U.iso(d), anios: d.getFullYear() - n.getFullYear(), hijos: o.hijo ? [o.hijo] : [], listo: ((S.data.atletas[o.id] || {}).felicitado || {})[o.slot] === d.getFullYear() }); out.push(ya[k]);
    };
    const act = App.activos();
    act.forEach(a => add({ key: 'c' + U.onlyDigits(a.documento), id: a.id, slot: 'atleta', nombre: U.fullName(a), atleta: a, tel: App.telAtleta(a) || a.repTelefono, propio: !!App.telAtleta(a), rol: App.catName(a.categoria) }, a.fechaNacimiento));
    if (adm) act.forEach(a => [['padre', 'Padre'], ['madre', 'Madre'], ['rep', a.repParentesco && a.repParentesco !== 'Otro' ? a.repParentesco : 'Representante']].forEach(([p, r]) => {
      const c = a[p + 'Cedula'];
      add({ key: c ? 'c' + U.onlyDigits(c) : '', id: a.id, slot: p, nombre: a[p + 'Nombre'], tel: a[p + 'Telefono'] || (c && c === a.repCedula ? a.repTelefono : ''), rol: r, hijo: U.fullName(a) }, a[p + 'Nacimiento']);
    }));
    return out.sort((x, y) => x.faltan - y.faltan || !!y.atleta - !!x.atleta || x.nombre.localeCompare(y.nombre, 'es'));
  };

  const mensaje = o => {
    const n = pila(o.nombre), club = '*' + CFG.CLUB.nombre + '*', fin = ' ⚽💛❤️💚';
    if (!o.atleta) return '🎉 *¡Feliz cumpleaños, ' + n + '!* 🎂\n\nHoy toda la familia de la ' + club + ' te desea un día lleno de alegría, salud y bendiciones.\n\nGracias por acompañar a ' + une(o.hijos.map(pila)) + ' en cada entrenamiento y cada partido. ¡Eres parte de este equipo!' + fin;
    if (U.age(o.atleta.fechaNacimiento) >= 18) return '🎉 *¡Feliz cumpleaños, ' + n + '!* 🎂\n\nToda la familia de la ' + club + ' te desea un día lleno de alegría, salud y muchos goles.' + fin;
    return '🎉 *¡Feliz cumpleaños, ' + n + '!* 🎂\n\nHoy cumples ' + o.anios + ' años y toda la familia de la ' + club + ' te desea un día lleno de alegría, salud y muchos goles.\n\n¡Que lo disfrutes mucho en familia, crack!' + fin;
  };

  /* ── Filas ── */
  let filas = {};
  const boton = (o, id) => o.faltan || !edita() ? '' : !o.tel ? '<span class="muted">Sin teléfono</span>' : o.listo ? '<div class="cum-ok"><span class="badge b-green">Felicitado</span><button class="lnk" data-cum="' + id + '">Enviar otra vez</button></div>' : '<button class="btn btn-sm btn-wa" data-cum="' + id + '" aria-label="Felicitar a ' + esc(o.nombre) + ' por WhatsApp">' + ico('wa', 'width:16px') + ' Felicitar</button>';
  App.cumpleRow = o => {
    const id = U.uid('c'); filas[id] = o; const d = U.parseDate(o.dia);
    const cuando = !o.faltan ? 'Hoy cumple ' + o.anios : (o.faltan === 1 ? 'Mañana cumple ' : o.faltan < 7 ? U.DIAS[d.getDay()] + ', cumple ' : 'Cumple ') + o.anios;
    return '<div class="row lin cum' + (o.faltan ? '' : ' hoy') + '"><div class="datebox"><b>' + d.getDate() + '</b><span>' + U.MESES[d.getMonth()].slice(0, 3) + '</span></div>' + (o.atleta ? App.avatar(o.atleta) : '') + '<div class="grow"><b>' + esc(o.nombre) + '</b><div class="muted">' + cuando + '. ' + esc(o.rol) + (o.hijos.length ? ' de ' + esc(une(o.hijos)) : '') + (o.atleta && !o.faltan && o.tel && edita() ? '. Le llega ' + (o.propio ? 'a su WhatsApp' : 'al WhatsApp del representante') : '') + '</div></div><div class="cum-b">' + boton(o, id) + '</div></div>';
  };
  App.cumpleBind = el => $$('[data-cum]', el).forEach(b => {
    b.onclick = () => {
      const o = filas[b.dataset.cum]; U.wa(o.tel, mensaje(o)); if (C.PREVIEW) return;
      o.listo = true; const cel = b.closest('.cum-b'); cel.innerHTML = boton(o, b.dataset.cum); App.cumpleBind(cel);
      C.db.update('atletas/' + o.id + '/felicitado', { [o.slot]: +o.dia.slice(0, 4) }).catch(e => console.warn(e));
    };
  });

  /* ── Aviso en el Resumen ── */
  App.cumpleBanner = () => {
    const h = App.cumples(0); if (!h.length) return '';
    return '<a class="cum-ban" href="#/cumples">' + ico('gift', 'width:26px') + '<span class="grow"><b>' + (h.length === 1 ? 'Hoy está de cumpleaños ' + esc(h[0].nombre) : 'Hoy hay ' + h.length + ' cumpleaños') + '</b><span>' + (h.length === 1 ? esc(h[0].rol) + (h[0].hijos.length ? ' de ' + esc(une(h[0].hijos)) : '') : esc(une(h.slice(0, 4).map(o => pila(o.nombre))) + (h.length > 4 ? ' y más' : ''))) + '</span></span><em>Ver</em></a>';
  };

  /* ── Sección ── */
  let tipo = 'todos';
  App.views.cumples = {
    title: 'Cumpleaños', mod: 'atletas', sub: () => U.fdate(U.today(), 'long'),
    render(el) {
      const draw = () => {
        filas = {}; const all = App.cumples(366), l = all.filter(o => tipo === 'todos' || (tipo === 'atletas') === !!o.atleta), hoy = l.filter(o => !o.faltan), sem = l.filter(o => o.faltan && o.faltan <= 7), resto = l.filter(o => o.faltan > 7), mes = {};
        resto.forEach(o => { const k = o.dia.slice(0, 7); (mes[k] = mes[k] || []).push(o); });
        const card = (t, x, vacio) => '<div class="card mt"><div class="card-hd"><h3>' + t + '</h3>' + (x.length ? '<span class="badge">' + x.length + '</span>' : '') + '</div>' + (x.map(App.cumpleRow).join('') || App.empty(vacio)) + '</div>';
        el.innerHTML = (edita() ? '<div class="tabs">' + [['todos', 'Todos'], ['atletas', 'Deportistas'], ['familia', 'Padres y representantes']].map(([k, t]) => '<button class="' + (k === tipo ? 'on' : '') + '" data-t="' + k + '">' + t + '</button>').join('') + '</div>' : '') +
          card('Hoy', hoy, 'Hoy nadie está de cumpleaños.') + card('Próximos 7 días', sem, 'Nadie cumple años en los próximos 7 días.') + Object.entries(mes).map(([k, x]) => card(U.ymLabel(k), x)).join('');
        $$('[data-t]', el).forEach(b => b.onclick = () => { tipo = b.dataset.t; draw(); }); App.cumpleBind(el);
      };
      draw(); return draw;
    }
  };

  /* ── Alerta al entrar: una vez al día por usuario ── */
  App.hooks = (App.hooks || []).concat(() => {
    if (!S.me || !App.can('atletas') || !App.activos().length || $('.modal-ov')) return;
    const k = CFG.ID + '_cumple_' + ((S.user && (S.user.uid || S.user.email)) || S.rol), h = U.today(); if (localStorage.getItem(k) === h) return;
    const l = App.cumples(0); localStorage.setItem(k, h); if (!l.length) return;
    UI.modal({ title: l.length === 1 ? '¡Hoy hay un cumpleaños!' : '¡Hoy hay ' + l.length + ' cumpleaños!', body: '<p class="muted mb">' + (edita() ? 'El mensaje de WhatsApp ya está escrito. Solo falta enviarlo.' : 'Felicítalo cuando lo veas en la cancha.') + '</p>' + l.map(App.cumpleRow).join(''), onOpen: App.cumpleBind, actions: [{ label: 'Cerrar' }, { label: 'Ver todos los cumpleaños', cls: 'btn-primary', onClick: () => { App.go('cumples'); } }] });
  });
})();
