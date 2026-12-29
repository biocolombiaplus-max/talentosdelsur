/* ==========================================================================
   Documentos oficiales: elegir atleta, generar, descargar y enviar
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const DOCS = [
    ['ficha', 'Ficha técnica', 'Todos los datos del atleta con las firmas de la inscripción.'],
    ['solvencia', 'Solvencia administrativa', 'Con número consecutivo. Solo sale si el atleta está al día.'],
    ['convenio100', 'Convenio de exonerado', 'Exoneración del 100% de la mensualidad.'],
    ['convenio50', 'Convenio de media beca', 'Exoneración del 50% de la mensualidad.'],
    ['normas', 'Normas de entrenamiento', 'Normas ' + CFG.TEMPORADA + ' para firmar.'],
    ['estado', 'Estado de cuenta', 'Deudas, pagos y saldo a la fecha.']];
  const nombre = t => (DOCS.find(d => d[0] === t) || [])[1];
  const sugerido = (t, id) => { const p = App.cuenta(id).perfil; return (t === 'convenio50' && p === 'media') || (t === 'convenio100' && p === 'exonerado'); };

  async function generar(tipo, id, previo) {
    const a = App.atleta(id), cta = (S.data.cuentas || {})[id], e = App.cuenta(id), o = { priv: App.priv(), cta, adj: (S.data.adjuntos || {})[id] || {}, cuentaPago: App.cfg().cuentaPago };
    if (tipo === 'solvencia' && !previo) {
      if (a.estado !== 'activo') return UI.toast('Aprueba primero el ingreso del atleta', 'warn');
      if (e.debe > 0) return UI.modal({ title: 'Aún no está solvente', size: 'sm', body: '<p style="line-height:1.6">' + esc(U.fullName(a)) + ' debe <b>' + U.money(e.debe) + '</b>. La solvencia se habilita cuando su cuenta quede en cero.</p><ul class="simple">' + e.pendientes.map(c => '<li>' + esc(c.concepto) + ': ' + U.money(c.debe) + '</li>').join('') + '</ul>', actions: [{ label: 'Cerrar' }, { label: 'Registrar pago', cls: 'btn-primary', onClick: () => App.abonoForm(id) }] });
      const anio = new Date().getFullYear();
      if (!await UI.confirm('Se emitirá una solvencia con número nuevo para ' + U.fullName(a) + '.', { title: 'Emitir solvencia', ok: 'Emitir' })) return;
      const num = await C.db.next('config/privado/solvenciaUltima', CFG.FINANZAS.solvenciaDesde - 1);
      previo = { tipo, atletaId: id, atleta: U.fullName(a), num, anio, para: CFG.TEMPORADA, codigo: Math.random().toString(36).slice(2, 7).toUpperCase() + '-' + num, ts: Date.now(), por: S.me.nombre };
      await C.db.push('documentos', previo); App.audit('Emitió solvencia', num + '-' + anio + ' ' + U.fullName(a));
    }
    if (previo) Object.assign(o, { num: previo.num, anio: previo.anio, para: previo.para, codigo: previo.codigo, fecha: previo.ts });
    try { mostrar(tipo, a, await C.PDF.blob(tipo, a, o)); } catch (er) { console.error(er); UI.toast('No se pudo generar el documento', 'err'); }
  }
  function mostrar(tipo, a, blob) {
    const n = C.PDF.filename(tipo, a), ver = !C.PREVIEW && window.innerWidth > 760, url = ver ? URL.createObjectURL(blob) : '';
    UI.modal({ title: nombre(tipo), size: ver ? 'lg' : 'sm', body: '<p class="mb">' + esc(U.fullName(a)) + '</p>' + (ver ? '<iframe class="pdf" src="' + url + '" title="' + esc(nombre(tipo)) + '"></iframe>' : '<p class="muted">El documento está listo. Descárgalo para verlo o imprimirlo, o envíalo a la familia.</p>'),
      actions: (App.can('cartas', 'e') && /^(normas|convenio)/.test(tipo) ? [{ label: 'Firmar en la app', onClick: () => { setTimeout(() => App.nuevaCarta(tipo, [a.id]), 260); } }] : []).concat([{ label: 'Descargar PDF', cls: 'btn-primary', onClick: () => { U.saveBlob(blob, n); return false; } }, { label: 'Enviar por WhatsApp', cls: 'btn-wa', onClick: async () => { await C.Share.sharePdf(blob, n, 'Hola' + (a.repNombre ? ', ' + a.repNombre.split(' ')[0] : '') + '. Le enviamos: ' + nombre(tipo) + ' de ' + U.fullName(a) + '.\n' + CFG.CLUB.nombreCorto, a.repTelefono || a.telefono); return false; } }]) });
  }
  const tarj = (d, x) => '<button type="button" class="card doc" data-d="' + d[0] + '"><span class="di">' + ico('doc') + '</span><b>' + d[1] + '</b><small>' + d[2] + '</small>' + (x || '') + '</button>';
  App.generarDoc = generar;
  App.pintarDocsDe = (box, id) => {
    const pend = App.atleta(id).estado !== 'activo', l = App.list('documentos').filter(d => d.atletaId === id).sort((a, b) => b.ts - a.ts);
    box.innerHTML = '<div class="grid g3">' + DOCS.filter(d => !pend || ['ficha', 'normas'].includes(d[0])).map(d => tarj(d, sugerido(d[0], id) ? '<span class="badge b-green">Le corresponde</span>' : '')).join('') + '</div>' + (l.length ? '<div class="card mt"><div class="card-hd"><h3>Solvencias emitidas</h3></div>' + filas(l) + '</div>' : '');
    $$('[data-d]', box).forEach(b => b.onclick = () => generar(b.dataset.d, id)); reabrir(box);
  };
  const filas = l => l.map(d => '<div class="fila"><span class="grow"><b>N.° ' + d.num + ' - ' + d.anio + '</b><small>' + esc(d.atleta) + ', ' + U.fdatetime(d.ts) + '. Emitió ' + esc(d.por) + '</small></span><button class="btn btn-ghost btn-sm" data-re="' + d.id + '">Abrir</button></div>').join('');
  const reabrir = box => $$('[data-re]', box).forEach(b => b.onclick = () => { const d = S.data.documentos[b.dataset.re]; if (!App.atleta(d.atletaId)) return UI.toast('El atleta ya no está en la base de datos', 'warn'); generar('solvencia', d.atletaId, d); });
  App.views.documentos = {
    title: 'Documentos', mod: 'documentos', sub: 'Con membrete del club, listos para imprimir',
    render(el) {
      const draw = () => {
        const l = App.list('documentos').sort((a, b) => b.ts - a.ts);
        el.innerHTML = (App.can('cartas', 'e') ? '<a class="in-mini ct-mini mb" href="#/cartas"><span class="grow"><b>Cartas y firmas</b><span>Excusas para estudios, constancias, viajes y documentos con firma</span></span><em>Abrir</em></a>' : '') + '<div class="grid g3">' + DOCS.map(d => tarj(d)).join('') + '</div><div class="card mt"><div class="card-hd"><h3>Solvencias emitidas</h3><span class="sub">' + l.length + '</span></div>' + (filas(l.slice(0, 50)) || App.empty('Aún no se han emitido solvencias desde la plataforma.')) + '</div>';
        $$('[data-d]', el).forEach(b => b.onclick = () => { const t = b.dataset.d, act = App.activos(), sug = act.filter(a => sugerido(t, a.id)); App.elegirAtleta(nombre(t) + ': elige el atleta', id => generar(t, id), sug.length ? sug.concat(act.filter(a => !sug.includes(a))) : act); }); reabrir(el);
      };
      draw(); return draw;
    }
  };
})();
