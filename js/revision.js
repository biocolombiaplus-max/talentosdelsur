/* ==========================================================================
   Revisar y firmar fichas: una cola en orden de llegada. Cada ficha se lee
   completa, se ve qué falta, se aprueba y se firma. Al terminar pasa a la siguiente.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C, App = window.App, S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const adj = id => (S.data.adjuntos || {})[id] || {};
  const orden = l => l.sort((a, b) => (a.creado || 0) - (b.creado || 0));
  App.sinFirma = a => ['pendiente', 'activo'].includes(a.estado) && !adj(a.id).firmaClub;
  const porAprobar = () => orden(App.pendientes()), porFirmar = () => orden(App.activos().filter(App.sinFirma));
  App.porRevisar = () => porAprobar().concat(porFirmar());

  /* ── Firma del club: la primera vez se dibuja; después queda guardada para usarla con un toque ── */
  const llave = () => String((S.user && (S.user.uid || S.user.email)) || S.rol).replace(/[.#$/[\]]/g, '_');
  App.firmaBox = box => {
    const guardada = ((App.priv().firmas || {})[llave()]) || ''; let p = null, usa = !!guardada;
    const draw = () => {
      p = null;
      if (usa) { box.innerHTML = '<div class="fc-ok"><img src="' + guardada + '" alt="Tu firma"><div><b>' + esc(S.me.nombre) + '</b><span>' + esc(C.ROLES[S.rol].nombre) + '</span><button type="button" class="lnk">Cambiar firma</button></div></div>'; $('.lnk', box).onclick = () => { usa = false; draw(); }; return; }
      box.innerHTML = '<div class="sig"><canvas></canvas><span>Firma aquí con el dedo o el mouse</span></div><div class="row between mt-s"><label class="check"><input type="checkbox" checked><span>Guardar mi firma para las próximas fichas</span></label><button type="button" class="lnk">Borrar</button></div>';
      p = UI.firmaPad($('canvas', box), $('.sig', box), $('.lnk', box)); requestAnimationFrame(() => p && p.size());
    };
    draw();
    return { valor() {
      if (usa) return { img: guardada };
      const img = p.data(); if (!img) { $('.sig', box).classList.add('invalid'); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); UI.toast('Falta tu firma', 'warn'); return null; }
      return { img, guardar: $('input', box).checked };
    } };
  };
  App.firmaDatos = (id, f) => Object.assign({ ['adjuntos/' + id + '/firmaClub']: { img: f.img, por: S.me.nombre, rol: C.ROLES[S.rol].nombre, fecha: Date.now() } }, f.guardar ? { ['config/privado/firmas/' + llave()]: f.img } : {});

  /* ── Qué le falta a la ficha ── */
  const faltantes = a => {
    const j = adj(a.id), ad = U.age(a.fechaNacimiento) >= 18, f = [];
    if (!a.foto) f.push('Foto tipo carnet'); if (!a.lugarNacimiento) f.push('Lugar de nacimiento'); if (!a.casaEstudio && !ad) f.push('Casa de estudio y año');
    if (!ad && !a.repNacimiento) f.push('Fecha de nacimiento del representante'); if (!a.talla) f.push('Talla de uniforme'); if (!a.calzado) f.push('Calzado'); if (!a.estatura || !a.peso) f.push('Estatura y peso'); if (!a.alergias) f.push('Alergias');
    if (!a.seguro && a.tieneSeguro !== 'no') f.push('Si tiene seguro médico'); if (a.seguro && !a.seguroTelefono) f.push('Teléfono de emergencias del seguro'); if (a.origen === 'formulario' && !j.firmaRep) f.push(ad ? 'Firma del atleta' : 'Firma del representante');
    return f;
  };

  /* ── Lista ── */
  let tab = '';
  App.views.fichas = {
    title: 'Revisar y firmar', mod: 'config', sub: 'Fichas en orden de llegada',
    render(el) {
      const draw = () => {
        const g = { aprobar: porAprobar(), firmar: porFirmar(), firmadas: App.atletas().filter(a => adj(a.id).firmaClub).sort((a, b) => adj(b.id).firmaClub.fecha - adj(a.id).firmaClub.fecha) };
        if (!tab) tab = g.aprobar.length || !g.firmar.length ? 'aprobar' : 'firmar'; const l = g[tab], prim = g.aprobar.concat(g.firmar)[0], n = g.aprobar.length + g.firmar.length;
        el.innerHTML = '<div class="card rev-top"><div class="grow"><h3>' + (n ? (n === 1 ? 'Hay 1 ficha esperando tu firma' : 'Hay ' + n + ' fichas esperando tu firma') : 'Todas las fichas están firmadas') + '</h3><p class="muted">' + (n ? 'Empieza por la primera. Al firmarla se abre la siguiente.' : 'Cuando llegue una nueva, aparecerá aquí.') + '</p></div>' + (prim ? '<a class="btn btn-primary btn-lg" href="#/revisar/' + prim.id + '">Empezar a revisar</a>' : '') + '</div>' +
          '<div class="tabs mt">' + [['aprobar', 'Por aprobar'], ['firmar', 'Por firmar'], ['firmadas', 'Firmadas']].map(([k, t]) => '<button data-t="' + k + '" class="' + (k === tab ? 'on' : '') + '">' + t + ' <span class="dim">' + g[k].length + '</span></button>').join('') + '</div>' +
          (l.length ? '<div class="card lista rev-lista">' + l.map(a => {
            const f = tab === 'firmadas' ? [] : faltantes(a), fc = adj(a.id).firmaClub, pg = a.estado === 'pendiente' && adj(a.id).pago;
            return '<div class="fila">' + App.avatar(a) + '<span class="grow"><b>' + esc(U.fullName(a)) + '</b><small>' + (fc ? 'Firmó ' + esc(fc.por) + ', ' + U.fdatetime(fc.fecha) : 'Llegó el ' + U.fdatetime(a.creado)) + '</small></span><span class="mets">' + App.catBadge(a.categoria) + (fc ? '<span class="badge b-green">Firmada</span>' : f.length ? '<span class="badge b-gold">' + (f.length === 1 ? 'Falta 1 dato' : 'Faltan ' + f.length + ' datos') + '</span>' : '<span class="badge b-green">Completa</span>') + (pg ? '<span class="badge">Reportó pago</span>' : '') + '</span>' + (fc ? '<button class="btn btn-ghost btn-sm" data-pdf="' + a.id + '">Abrir ficha</button>' : '<a class="btn btn-primary btn-sm" href="#/revisar/' + a.id + '">' + (a.estado === 'pendiente' ? 'Revisar' : 'Firmar') + '</a>') + '</div>';
          }).join('') + '</div>' : '<div class="card">' + App.empty({ aprobar: 'No hay fichas por aprobar.', firmar: 'No hay fichas por firmar.', firmadas: 'Aún no hay fichas firmadas.' }[tab]) + '</div>');
        $$('[data-t]', el).forEach(b => b.onclick = () => { tab = b.dataset.t; draw(); }); $$('[data-pdf]', el).forEach(b => b.onclick = () => App.generarDoc('ficha', b.dataset.pdf));
      };
      draw(); return draw;
    }
  };

  /* ── Una ficha ── */
  function firmar(a, luego) {
    UI.modal({ title: 'Firmar la ficha de ' + U.fullName(a), body: '<p class="muted mb">Tu firma, tu nombre y la fecha quedan en la ficha PDF.</p><div id="fcB"></div>', onOpen(ov) { ov._firma = App.firmaBox($('#fcB', ov)); },
      actions: [{ label: 'Cancelar' }, { label: 'Firmar ficha', cls: 'btn-primary', onClick: async ov => { const f = ov._firma.valor(); if (!f) return false; await C.db.update('', App.firmaDatos(a.id, f)); App.audit('Firmó ficha', U.fullName(a)); UI.toast('Ficha firmada'); luego(); } }] });
  }
  App.views.revisar = {
    title: 'Revisar ficha', mod: 'config', sub: '',
    render(el, args) {
      const id = args[0];
      const draw = () => {
        const a = App.atleta(id); if (!a) { el.innerHTML = '<div class="card">' + App.empty('No encontramos esta ficha.') + '</div>'; return; }
        const cola = App.porRevisar(), i = cola.findIndex(x => x.id === id), sig = cola[i + 1] || cola.find(x => x.id !== id), f = faltantes(a), pend = a.estado === 'pendiente', j = adj(id), fc = j.firmaClub;
        const luego = () => { const q = App.porRevisar().find(x => x.id !== id); App.go(q ? 'revisar/' + q.id : 'fichas'); };
        el.innerHTML = '<div class="row between rev-nav"><a class="volver" href="#/fichas">Volver a la lista</a>' + (i >= 0 ? '<span class="muted">Ficha ' + (i + 1) + ' de ' + cola.length + '</span>' : '') + '</div>' +
          '<div class="card ficha"><div class="ficha-top">' + App.avatar(a, 'lg') + '<div class="grow"><h3>' + esc(U.fullName(a)) + '</h3>' + App.hermanosHTML(a, 'revisar') + '<div class="row-wrap mt-s">' + App.catBadge(a.categoria) + App.estadoBadge(a.estado) + (fc ? '<span class="badge b-green">Firmada</span>' : '') + '</div></div></div>' +
          (f.length ? '<div class="rev-falta"><div class="grow"><b>' + (f.length === 1 ? 'Falta 1 dato' : 'Faltan ' + f.length + ' datos') + '</b><span>' + esc(f.join(', ')) + '. Puedes aprobar y completarlo después.</span></div>' + (a.repTelefono ? '<button class="btn btn-wa btn-sm" id="pide">' + ico('wa', 'width:16px') + ' Pedir a la familia</button>' : '') + '</div>' : '<div class="rev-bien"><b>La ficha está completa</b></div>') +
          '<div class="row-wrap mt"><button class="btn btn-ghost" id="ver">' + ico('doc', 'width:17px') + ' Ver ficha PDF</button><button class="btn btn-ghost" id="edi">Corregir datos</button><label class="btn btn-ghost"><input type="file" accept="image/*" hidden id="fot">' + (a.foto ? 'Cambiar foto' : 'Subir foto') + '</label></div></div><div id="dat" class="mt"></div>' +
          '<div class="card mt"><div class="card-hd"><h3>Autorizaciones y firmas</h3></div><ul class="rev-aut">' + C.LEGAL.CLAUSULAS.map(c => '<li class="' + (a[c.id] ? 'si' : 'no') + '"><span>' + esc(c.titulo) + '</span><b>' + (a[c.id] ? 'Aceptado' : c.req ? 'Sin aceptar' : 'No autorizó') + '</b></li>').join('') + '</ul><div class="rev-firmas">' + [[j.firmaRep, U.age(a.fechaNacimiento) >= 18 ? 'Atleta' : 'Representante'], [j.firmaAtleta, 'Alumno'], [fc && fc.img, 'Club']].map(([img, t]) => '<div>' + (img ? '<img src="' + img + '" alt="Firma: ' + t + '">' : '<em>' + (t === 'Club' && fc ? 'Firmada' : 'Sin firma') + '</em>') + '<span>' + t + '</span></div>').join('') + '</div></div>' +
          '<div class="rev-bar">' + (pend ? '<button class="btn btn-danger" id="rec">Rechazar</button>' : '') + (sig ? '<a class="btn btn-ghost" href="#/revisar/' + sig.id + '">Dejar para después</a>' : '') + (fc ? '' : '<button class="btn btn-primary" id="ok">' + ico('pen', 'width:18px') + (pend ? ' Aprobar y firmar' : ' Firmar ficha') + '</button>') + '</div>';
        App.datosDe($('#dat', el), a);
        $('#ver', el).onclick = () => App.generarDoc('ficha', id); $('#edi', el).onclick = () => App.editarAtleta(a);
        $('#fot', el).onchange = async e => { try { await C.db.update('atletas/' + id, { foto: await UI.recorte(e.target.files[0], 300, 360) }); if (fc) await C.db.set('adjuntos/' + id + '/firmaClub', null); UI.toast('Foto guardada'); } catch (er) { UI.toast('No se pudo leer la imagen. Prueba con otra foto.', 'err'); } };
        if ($('#pide', el)) $('#pide', el).onclick = () => U.wa(a.repTelefono, 'Hola' + (a.repNombre ? ', ' + a.repNombre.split(' ')[0] : '') + '. Le escribimos de *' + CFG.CLUB.nombreCorto + '*.\n\nRecibimos la ficha de *' + U.fullName(a) + '*. Para completarla nos falta:\n' + f.map(x => '• ' + x).join('\n') + '\n\nPuede enviarlo por aquí. ¡Gracias!');
        if ($('#ok', el)) $('#ok', el).onclick = () => pend ? App.aprobar(a, luego) : firmar(a, luego);
        if ($('#rec', el)) $('#rec', el).onclick = async () => { if (!await UI.confirm('¿Rechazar la ficha de ' + U.fullName(a) + '?', { danger: true, ok: 'Rechazar' })) return; await C.db.update('atletas/' + id, { estado: 'rechazado' }); App.audit('Cambió estado a rechazado', U.fullName(a)); luego(); };
      };
      draw(); return draw;
    }
  };
})();
