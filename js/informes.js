/* ==========================================================================
   Informe mensual: el entrenador valora en segundos, la app arma el resto
   (asistencia, partidos, crecimiento) y la familia lo recibe en PDF y en la app.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App, I = window.INFORME, K = window.CRECE; const { U, UI, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico, fam = () => S.rol === 'representante', CL = CFG.CLUB;
  const n1 = n => Number(n).toLocaleString(CFG.LOCALE, { maximumFractionDigits: 1 }), mover = (m, k) => U.ym(new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)), mesT = ym => U.ymLabel(ym).toLowerCase();
  const misCats = () => { const c = S.me && S.me.categorias; return !c ? [] : Array.isArray(c) ? c.map(String) : Object.keys(c); };
  /* Hasta el día 20 se trabaja el mes que terminó; después, el que va corriendo */
  const mesPropio = () => { const h = U.today(); return +h.slice(8) > 20 ? h.slice(0, 7) : I.mesAntes(h.slice(0, 7)); };
  const ui = App.ui.informes = { ym: '', cat: null }, guardado = (id, ym) => ((S.data.informes || {})[id] || {})[ym] || null;
  const datos = (a, ym) => I.datos({ a, ym, hoy: U.today(), desde: a.aprobadoEn ? U.iso(new Date(a.aprobadoEn)) : '', entrenamientos: S.data.entrenamientos, partidos: S.data.partidos, nutri: App.nutricionDe(a).l, valor: guardado(a.id, ym) });
  App.informeDatos = datos;
  App.informeNuevo = a => { const l = Object.entries((S.data.informes || {})[a.id] || {}).filter(x => x[1].publicado).sort((x, y) => y[0].localeCompare(x[0]))[0]; return l ? l[0] : ''; };
  App.informeTarjeta = a => { const ym = App.informeNuevo(a); if (!ym) return ''; const d = datos(a, ym); return '<a class="in-mini" href="#/informes/' + a.id + '/' + ym + '"><span class="grow"><small>Informe de ' + mesT(ym) + '</small><b>' + esc(d.titulo) + '</b><span>' + esc(d.frase) + '</span></span><em>Ver informe</em></a>'; };

  /* ── Piezas ── */
  const anillo = (p, t) => { const r = 40, c = 2 * Math.PI * r; return '<svg class="in-ring" viewBox="0 0 100 100" role="img" aria-label="' + t + '"><circle cx="50" cy="50" r="' + r + '"/><circle class="v" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 50 50)"/><text x="50" y="59" text-anchor="middle">' + p + '%</text></svg>'; };
  const barras = n => '<span class="in-lv n' + n + '" role="img" aria-label="' + n + ' de 4">' + [1, 2, 3, 4].map(k => '<i class="' + (k <= n ? 'on' : '') + '"></i>').join('') + '</span>';
  function cuerpo(d) {
    const A = d.A, P = d.P, prox = App.nextEvents(d.a.categoria, 3, d.a.id);
    return '<section class="in-hero">' + App.avatar(d.a, 'lg') + '<div class="grow"><small>Informe de ' + mesT(d.ym) + '. ' + esc(App.catName(d.a.categoria)) + '</small><h3>' + esc(d.titulo) + '</h3><p>' + esc(d.frase) + '</p></div>' + (A.pct == null ? '' : '<div class="in-as">' + anillo(A.pct, 'Asistencia ' + A.pct + ' por ciento') + '<small>de asistencia</small></div>') + '</section>' +
      (d.logros.length ? '<div class="in-log">' + d.logros.map(l => '<div>' + ico(l[0]) + '<span><b>' + esc(l[1]) + '</b><small>' + esc(l[2]) + '</small></span></div>').join('') + '</div>' : '') +
      (d.nota ? '<blockquote class="in-nota"><p>' + esc(d.nota) + '</p><cite>' + esc(d.autor) + ', entrenador(a)</cite></blockquote>' : '') +
      '<div class="grid g2 mt"><div class="card"><div class="card-hd"><h3>Entrenamientos</h3><span class="sub">' + (A.total ? A.vino + ' de ' + A.total : '') + '</span></div>' + (A.total ? '<div class="in-dias">' + A.l.map(x => '<div class="' + (x.vino ? 'si' : 'no') + '" title="' + esc((x.vino ? 'Vino' : 'Faltó') + (x.tema ? ': ' + x.tema : '')) + '"><b>' + +x.fecha.slice(8) + '</b><span>' + U.DIAS[U.parseDate(x.fecha).getDay()].slice(0, 3) + '</span>' + (x.vino ? ico('ok') : '<em>Faltó</em>') + '</div>').join('') + '</div>' + (d.ant.pct != null ? '<p class="muted mt">El mes anterior vino al ' + d.ant.pct + '%.</p>' : '') : App.empty('No se pasó asistencia este mes.')) + '</div>' +
      '<div class="card"><div class="card-hd"><h3>Partidos</h3><span class="sub">' + (P.grupo ? 'Jugó ' + P.jugo + ' de ' + P.grupo : '') + '</span></div>' + (P.l.map(p => { const w = p.gf > p.gc ? 'W' : p.gf < p.gc ? 'L' : 'D'; return '<div class="fila"><span class="in-res ' + w + '">' + p.gf + ' - ' + p.gc + '</span><span class="grow"><b>' + esc(p.rival) + '</b><small>' + U.fdate(p.fecha, 'short') + '. ' + p.modo + '</small></span><span class="mets in-m">' + (p.g ? '<span class="badge b-green">' + p.g + (p.g > 1 ? ' goles' : ' gol') + '</span>' : '') + (p.as ? '<span class="badge b-green">' + p.as + (p.as > 1 ? ' pases' : ' pase') + ' de gol</span>' : '') + (p.mvp ? '<span class="badge b-gold">Figura</span>' : '') + (p.am ? '<span class="badge b-gold">Amarilla</span>' : '') + (p.ro ? '<span class="badge b-red">Roja</span>' : '') + '</span></div>'; }).join('') || App.empty('Su grupo no jugó partidos este mes.')) + '</div>' +
      (d.val.length ? '<div class="card"><div class="card-hd"><h3>Cómo lo ve su entrenador</h3></div>' + d.val.map(v => '<div class="in-v"><span><b>' + v.t + '</b><small>' + v.d + '</small></span><span>' + barras(v.n) + '<em>' + I.NIVEL[v.n] + '</em></span></div>').join('') + '</div>' : '') +
      '<div class="card"><div class="card-hd"><h3>Crecimiento y nutrición</h3></div>' + (d.u ? '<div class="in-nu ' + d.u.estado.nivel + '"><b>' + esc(d.u.estado.familia) + '</b></div><dl class="nm-dat mt"><div><dt>Peso</dt><dd>' + n1(d.u.peso) + ' kg' + dif(d, 'peso', ' kg') + '</dd></div><div><dt>Estatura</dt><dd>' + n1(d.u.estatura) + ' cm' + dif(d, 'estatura', ' cm') + '</dd></div><div><dt>IMC</dt><dd>' + n1(d.u.imc) + '</dd></div></dl><p class="muted mt">' + esc(K.recomendar(d.u, []).casa[0].join('. ')) + '</p>' + (d.u.estado.nivel === 'ok' ? '' : '<p class="mt"><b>' + esc(K.recomendar(d.u, []).consulta) + '</b></p>') + '<p class="mt"><a href="#/nutricion' + (fam() ? '' : '/' + d.a.id) + '">Ver su curva de crecimiento</a></p>' : App.empty('No se midió este mes.')) + '</div></div>' +
      '<div class="in-meta mt"><small>Meta para el próximo mes</small><b>' + esc(d.meta) + '</b></div>' + (prox.length && d.ym >= U.ym() ? '<div class="card mt"><div class="card-hd"><h3>Lo que viene</h3></div>' + prox.map(App.evRow).join('') + '</div>' : '');
  }
  const dif = (d, k, un) => { if (!d.pv) return ''; const x = d.u[k] - d.pv[k]; return Math.abs(x) < .05 ? '' : ' <small class="muted">(' + (x > 0 ? '+' : '−') + n1(Math.abs(x)) + un + ')</small>'; };

  /* ── PDF y envío ── */
  const pdf = d => C.PDF.blob('informe', d.a, { d, evs: d.ym >= U.ym() ? App.nextEvents(d.a.categoria, 3, d.a.id) : [], cat: App.catName(d.a.categoria) }), nomF = d => 'Informe_' + d.ym + '_' + U.fullName(d.a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '.pdf';
  const marca = (a, ym, x) => C.db.update('informes/' + a.id + '/' + ym, x);
  async function enviar(d) {
    const a = d.a, ad = !a.repNombre, quien = ad ? d.nom : a.repNombre.split(' ')[0], b = await pdf(d);
    const ok = await C.Share.sharePdf(b, nomF(d), 'Hola, ' + quien + '. Este es el *informe de ' + mesT(d.ym) + '*' + (ad ? '' : ' de *' + d.nom + '*') + ' en ' + CL.nombreCorto + '.\n\n' + d.titulo + ' ' + d.frase + '\n\nMeta del próximo mes: ' + d.meta + '\n\nTambién lo ves en la app: ' + C.Share.baseUrl() + 'app.html', a.repTelefono || a.telefono);
    if (ok) { await marca(a, d.ym, { publicado: true, enviado: Date.now() }); App.audit('Envió informe mensual', U.fullName(a) + ', ' + mesT(d.ym)); } return ok;
  }

  /* ── Valorar: cinco toques ── */
  function valorar(a, ym, cola) {
    const g = guardado(a.id, ym) || {}, v = Object.assign({}, g.valor), sig = (cola || []).filter(x => x.id !== a.id), body = document.createElement('div');
    const conV = () => I.datos({ a, ym, hoy: U.today(), desde: a.aprobadoEn ? U.iso(new Date(a.aprobadoEn)) : '', entrenamientos: S.data.entrenamientos, partidos: S.data.partidos, nutri: App.nutricionDe(a).l, valor: { valor: v } });
    body.innerHTML = '<p class="muted mb">' + esc(conV().frase) + '</p>' + I.ITEMS.map(i => '<div class="in-q"><span><b>' + i[1] + '</b><small>' + i[2] + '</small></span><div role="radiogroup" aria-label="' + i[1] + '">' + [1, 2, 3, 4].map(n => '<button type="button" role="radio" aria-checked="' + (v[i[0]] === n) + '" data-i="' + i[0] + '" data-n="' + n + '">' + I.NIVEL[n] + '</button>').join('') + '</div></div>').join('') + '<div class="field mt"><label>Mensaje para la familia</label><textarea id="inN" rows="4" maxlength="420" placeholder="Qué hizo bien y en qué van a trabajar">' + esc(g.nota || '') + '</textarea></div><button type="button" class="btn btn-ghost btn-sm mt-s" id="inS">Escribirlo por mí</button><div class="field mt"><label>Meta del próximo mes</label><input id="inM" maxlength="140" value="' + esc(g.meta || '') + '" placeholder="' + esc(conV().meta) + '"></div>';
    $$('[data-i]', body).forEach(b => b.onclick = () => { v[b.dataset.i] = +b.dataset.n; $$('[data-i="' + b.dataset.i + '"]', body).forEach(x => x.setAttribute('aria-checked', x === b)); $('#inM', body).placeholder = conV().meta; }); $('#inS', body).onclick = () => { $('#inN', body).value = I.sugerir(conV()); };
    const guarda = async () => { const f = I.ITEMS.find(i => !v[i[0]]); if (f) { UI.toast('Falta valorar ' + f[1].toLowerCase(), 'warn'); return false; } await marca(a, ym, { valor: v, nota: $('#inN', body).value.trim() || null, meta: $('#inM', body).value.trim() || null, por: S.me.nombre, creado: Date.now() }); return true; };
    UI.modal({ title: U.fullName(a), size: 'lg', body, actions: [{ label: sig.length ? 'Guardar' : 'Cancelar', onClick: async () => sig.length ? guarda() : true }, sig.length ? { label: 'Guardar y seguir con ' + sig[0].nombres.split(' ')[0], cls: 'btn-primary', onClick: async () => { if (!await guarda()) return false; setTimeout(() => valorar(sig[0], ym, sig), 230); } } : { label: 'Guardar', cls: 'btn-primary', onClick: async () => { if (!await guarda()) return false; UI.toast('Valoración guardada'); } }] });
  }

  /* ── Vistas ── */
  App.views.informes = {
    title: 'Informe mensual', mod: 'informes', sub: () => fam() ? 'Cómo le fue en el club' : 'Asistencia, partidos y crecimiento para las familias',
    render(el, args) {
      if (!ui.ym) ui.ym = mesPropio(); if (ui.cat == null) ui.cat = misCats().length ? 'mias' : '';
      if (fam()) return familia(el, args); if (args[0]) return uno(el, args[0], args[1]);
      const draw = () => {
        const ym = ui.ym, m = misCats(), base = App.activos().filter(a => !ui.cat || (ui.cat === 'mias' ? m.includes(String(a.categoria)) : a.categoria === ui.cat)).sort((a, b) => a.categoria.localeCompare(b.categoria) || U.fullName(a).localeCompare(U.fullName(b))), ds = base.map(a => ({ a, d: datos(a, ym), g: guardado(a.id, ym) || {} })), falta = ds.filter(x => !x.d.listo).map(x => x.a), pub = ds.filter(x => x.g.publicado).length, listos = ds.filter(x => x.d.listo && !x.g.publicado);
        el.innerHTML = '<div class="nm-per"><button class="icon-btn" data-m="-1" aria-label="Mes anterior">‹</button><input type="month" id="im" aria-label="Mes" value="' + ym + '"><button class="icon-btn" data-m="1" aria-label="Mes siguiente">›</button><select id="ic" aria-label="Grupo">' + (m.length ? '<option value="mias"' + (ui.cat === 'mias' ? ' selected' : '') + '>Mis categorías</option>' : '') + App.opts(App.catOpts(), ui.cat, 'Todas las categorías') + '</select></div>' +
          '<section class="nu-pan nm-pan"><div class="nm-top"><div><small>Informes de ' + mesT(ym) + '</small><strong>' + pub + ' de ' + ds.length + '</strong><span>' + (falta.length ? 'Faltan ' + falta.length + ' por valorar. Son cinco toques por atleta.' : listos.length ? 'Todos valorados. Ya los puedes enviar.' : 'Las familias ya tienen su informe.') + '</span></div><div class="nm-ac">' + (falta.length ? '<button class="btn btn-primary btn-lg" id="iv">Valorar al grupo</button>' : '') + (listos.length ? '<button class="btn btn-' + (falta.length ? 'ghost' : 'primary btn-lg') + '" id="ip">Publicar ' + listos.length + ' en la app</button>' : '') + '</div></div></section>' +
          '<div class="card mt lista">' + (ds.map(({ a, d, g }) => '<div class="fila in-f"><a class="grow row" href="#/informes/' + a.id + '/' + ym + '">' + App.avatar(a) + '<span class="grow"><b>' + esc(U.fullName(a)) + '</b><small>' + [d.A.pct != null ? 'Asistencia ' + d.A.pct + '%' : 'Sin asistencia registrada', d.P.jugo ? d.P.jugo + (d.P.jugo > 1 ? ' partidos' : ' partido') : '', d.P.goles ? d.P.goles + (d.P.goles > 1 ? ' goles' : ' gol') : ''].filter(Boolean).join(', ') + '</small></span></a><span class="badge ' + (g.publicado ? 'b-green' : d.listo ? 'b-gold' : '') + '">' + (g.enviado ? 'Enviado' : g.publicado ? 'Publicado' : d.listo ? 'Listo' : 'Por valorar') + '</span>' + (d.listo ? '<button class="btn btn-wa btn-sm" data-e="' + a.id + '">Enviar</button>' : '<button class="btn btn-ghost btn-sm" data-v="' + a.id + '">Valorar</button>') + '</div>').join('') || App.empty('No hay atletas activos en este grupo.')) + '</div>';
        $('#im', el).onchange = e => { if (e.target.value) { ui.ym = e.target.value; draw(); } }; $$('[data-m]', el).forEach(b => b.onclick = () => { ui.ym = mover(ui.ym, +b.dataset.m); draw(); }); $('#ic', el).onchange = e => { ui.cat = e.target.value; draw(); };
        if ($('#iv', el)) $('#iv', el).onclick = () => valorar(falta[0], ym, falta); $$('[data-v]', el).forEach(b => b.onclick = () => { const i = falta.findIndex(a => a.id === b.dataset.v); valorar(falta[i], ym, falta.slice(i)); });
        $$('[data-e]', el).forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = 'Preparando…'; try { await enviar(datos(App.atleta(b.dataset.e), ym)); } finally { if (b.isConnected) { b.disabled = false; b.textContent = 'Enviar'; } } });
        if ($('#ip', el)) $('#ip', el).onclick = async () => { if (!await UI.confirm('Cada familia verá el informe de ' + mesT(ym) + ' de su hijo en la app. Son ' + listos.length + '.', { title: 'Publicar informes', ok: 'Publicar' })) return; const up = {}; listos.forEach(x => { up['informes/' + x.a.id + '/' + ym + '/publicado'] = true; }); await C.db.update('', up); App.audit('Publicó informes', mesT(ym) + ', ' + listos.length); UI.toast('Informes publicados'); };
      };
      draw(); return draw;
    }
  };
  function uno(el, id, ym0) {
    const ym = /^\d{4}-\d\d$/.test(ym0 || '') ? ym0 : ui.ym, draw = () => {
      const a = App.atleta(id); if (!a) { el.innerHTML = '<div class="card">' + App.empty('No se encontró este atleta.') + '</div>'; return; } const d = datos(a, ym), g = guardado(id, ym) || {}, ed = App.can('informes', 'e');
      el.innerHTML = '<a class="volver" href="#/informes">Volver a los informes</a><div class="row-wrap mb">' + (ed ? '<button class="btn btn-' + (d.listo ? 'ghost' : 'primary') + '" id="iv">' + (d.listo ? 'Cambiar valoración' : 'Valorar a ' + esc(d.nom)) + '</button><button class="btn btn-wa" id="ie">' + ico('wa', 'width:17px') + ' Enviar a la familia</button>' : '') + '<button class="btn btn-ghost" id="id">Descargar PDF</button>' + (g.publicado ? '<span class="badge b-green">La familia ya lo ve</span>' : '') + '</div>' + cuerpo(d);
      if (ed) { $('#iv', el).onclick = () => valorar(a, ym); $('#ie', el).onclick = () => enviar(d); } $('#id', el).onclick = async () => U.saveBlob(await pdf(d), nomF(d));
    }; draw(); return draw;
  }
  function familia(el, args) {
    if (args[0] && App.atleta(args[0])) S.atletaId = args[0]; let ym = args[1] || '';
    const draw = () => {
      const hs = App.atletas(), a = App.atleta(S.atletaId) || hs[0]; if (!a) { el.innerHTML = '<div class="card">' + App.empty('Tu usuario aún no tiene atletas vinculados.') + '</div>'; return; }
      const l = Object.entries((S.data.informes || {})[a.id] || {}).filter(x => x[1].publicado).map(x => x[0]).sort().reverse(), m = l.includes(ym) ? ym : l[0];
      el.innerHTML = (hs.length > 1 ? '<div class="tabs hijos">' + hs.map(h => '<button data-h="' + h.id + '" class="' + (h.id === a.id ? 'on' : '') + '">' + esc(h.nombres.split(' ')[0]) + '</button>').join('') + '</div>' : '') + (m ? '<div class="row-wrap mb">' + (l.length > 1 ? '<select id="im" aria-label="Mes" style="width:auto">' + App.opts(l.map(x => [x, U.ymLabel(x)]), m) + '</select>' : '') + '<button class="btn btn-ghost" id="id">Descargar PDF</button></div>' + cuerpo(datos(a, m)) : '<div class="card">' + App.empty('Cada mes el club publica aquí el informe de ' + a.nombres.split(' ')[0] + '.') + '</div>');
      $$('[data-h]', el).forEach(b => b.onclick = () => { S.atletaId = b.dataset.h; ym = ''; draw(); }); if ($('#im', el)) $('#im', el).onchange = e => { ym = e.target.value; draw(); }; if ($('#id', el)) $('#id', el).onclick = async () => { const d = datos(a, m); U.saveBlob(await pdf(d), nomF(d)); };
    }; draw(); return draw;
  }
})();
