/* ==========================================================================
   Alineación del partido en la cancha y plantel resumido para las delegadas.
   Una delegada es una mamá, papá o representante que colabora con un grupo:
   ve lo suyo como familia y además convoca y alinea en sus categorías. Nunca
   lee las fichas: recibe solo nombre, camiseta, posición y categoría.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI, CAT, CFG } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc;
  /* Jugadores por línea, de la defensa al ataque; el portero va aparte */
  const FORM = { 11: ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'], 9: ['3-3-2', '3-2-3', '2-4-2', '3-4-1'], 7: ['2-3-1', '3-2-1', '2-2-2', '3-1-2'], 5: ['1-2-1', '2-2', '2-1-1'] };
  const corto = s => (s.nombres || '').split(' ')[0] + ' ' + (s.apellidos || '').split(' ')[0].slice(0, 1) + '.';
  const esDel = () => S.me && S.me.rol === 'delegada', misCats = () => Object.keys((S.me && S.me.categorias) || {});
  App.esDelegada = esDel;
  App.puedeConvocar = p => App.can('convocar', 'e') && (!esDel() || misCats().includes(String(p.categoria)));
  /* Las delegadas usan el plantel resumido; el cuerpo técnico, las fichas */
  App.puedePlanilla = p => App.can('envivo', 'e') && (!esDel() || misCats().includes(String(p.categoria)));
  App.misCats = misCats;
  App.plantelBase = () => S.rol === 'logistica' ? Object.values(S.data.plantel || {}).flatMap(x => U.list(x)) : esDel() ? misCats().flatMap(c => U.list((S.data.plantel || {})[c])) : App.activos();

  /* Mantiene al día el resumen cada vez que la administración abre la app o cambia una ficha */
  (App.hooks = App.hooks || []).push(() => {
    if (!App.can('atletas', 'e') || !S.data.atletas || !S.data.plantel || !Object.keys(S.data.atletas).length) return; const act = S.data.plantel, up = {}, meta = {};
    App.activos().forEach(a => { const c = a.categoria; if (!c) return; const v = { nombres: a.nombres, apellidos: a.apellidos, categoria: c }; if (a.dorsal) v.dorsal = a.dorsal; if (a.posicion) v.posicion = a.posicion; (meta[c] = meta[c] || {})[a.id] = 1; const o = (act[c] || {})[a.id]; if (!o || ['nombres', 'apellidos', 'dorsal', 'posicion'].some(k => (o[k] || '') !== (v[k] || ''))) up['plantel/' + c + '/' + a.id] = v; });
    Object.keys(act).forEach(c => Object.keys(act[c] || {}).forEach(i => { if (!(meta[c] || {})[i]) up['plantel/' + c + '/' + i] = null; }));
    if (Object.keys(up).length) C.db.update('', up).catch(() => { });
  });

  App.alineacion = p => {
    const conv = App.plantelBase().filter(s => (p.convocados || {})[s.id]); if (!conv.length) return UI.toast('Primero haz la convocatoria', 'warn');
    const g = p.alineacion || {}, mod0 = g.modalidad || (conv.length >= 11 ? 11 : conv.length >= 9 ? 9 : conv.length >= 7 ? 7 : 5), st = { mod: +mod0, f: g.formacion || FORM[mod0][0], x: Object.assign({}, g.puestos), cap: g.capitan || '', sel: null }, by = id => conv.find(s => s.id === id), body = document.createElement('div');
    Object.keys(st.x).forEach(k => { if (!by(st.x[k])) delete st.x[k]; });
    const puestos = () => { const l = st.f.split('-').map(Number), r = [{ i: 0, li: 'POR', x: 50, y: 90 }]; let i = 1; l.forEach((n, k) => { for (let j = 0; j < n; j++) r.push({ i: i++, li: k === 0 ? 'DEF' : k === l.length - 1 ? 'DEL' : 'MED', x: (j + 1) * 100 / (n + 1), y: 72 - k * (58 / Math.max(1, l.length - 1)) }); }); return r; };
    const auto = () => { st.x = {}; const libres = conv.slice(), toma = li => { const k = libres.findIndex(s => CAT.LINEAS[s.posicion] === li); return k < 0 ? null : libres.splice(k, 1)[0]; }, ps = puestos(); ps.forEach(q => { const s = toma(q.li); if (s) st.x[q.i] = s.id; }); ps.forEach(q => { if (!st.x[q.i]) { const k = libres.findIndex(s => q.li === 'POR' || CAT.LINEAS[s.posicion] !== 'POR'); if (k >= 0) st.x[q.i] = libres.splice(k, 1)[0].id; } }); st.sel = null; };
    if (!p.alineacion) auto();
    const draw = () => {
      const ps = puestos(), us = new Set(ps.map(q => st.x[q.i]).filter(Boolean)), sup = conv.filter(s => !us.has(s.id));
      body.innerHTML = '<div class="al-op"><select id="am" aria-label="Modalidad">' + App.opts([[11, 'Fútbol 11'], [9, 'Fútbol 9'], [7, 'Fútbol 7'], [5, 'Fútbol 5']], st.mod) + '</select><select id="af" aria-label="Formación">' + App.opts(FORM[st.mod], st.f) + '</select><button class="btn btn-ghost btn-sm" id="aa">Armar sola</button></div><p class="muted mb">' + (st.sel == null ? 'Toca un puesto y luego a quien va a jugar ahí.' : 'Ahora toca a quien va en ese puesto.') + '</p><div class="al-c"><div class="al-cancha">' +
        ps.map(q => { const s = by(st.x[q.i]); return '<button type="button" data-q="' + q.i + '" class="' + (st.sel === q.i ? 'sel' : '') + (s ? '' : ' vac') + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + '%"><b>' + (s ? esc(s.dorsal || '–') : '+') + (s && st.cap === s.id ? '<i>C</i>' : '') + '</b><span>' + (s ? esc(corto(s)) : q.li) + '</span></button>'; }).join('') + '</div><div class="al-sup"><h4>Suplentes <span class="dim">' + sup.length + '</span></h4><div>' + (sup.map(s => '<button type="button" data-s="' + s.id + '"><b>' + esc(s.dorsal || '–') + '</b><span>' + esc(corto(s)) + '<small>' + (CAT.LINEAS[s.posicion] || '') + '</small></span></button>').join('') || '<p class="muted">Todos juegan.</p>') + '</div><label class="field mt">Capitán<select id="ac">' + App.opts(conv.filter(s => us.has(s.id)).map(s => [s.id, corto(s)]), st.cap, 'Sin elegir') + '</select></label></div></div>';
      $('#am', body).onchange = e => { st.mod = +e.target.value; st.f = FORM[st.mod][0]; auto(); draw(); }; $('#af', body).onchange = e => { const v = puestos().map(q => st.x[q.i]).filter(Boolean); st.f = e.target.value; const n = {}; puestos().forEach((q, k) => { if (v[k]) n[q.i] = v[k]; }); st.x = n; st.sel = null; draw(); }; $('#aa', body).onclick = () => { auto(); draw(); }; $('#ac', body).onchange = e => { st.cap = e.target.value; draw(); };
      $$('[data-q]', body).forEach(b => b.onclick = () => { const q = +b.dataset.q; if (st.sel == null) st.sel = q; else if (st.sel === q) { delete st.x[q]; st.sel = null; } else { const a = st.x[st.sel], z = st.x[q]; if (z) st.x[st.sel] = z; else delete st.x[st.sel]; if (a) st.x[q] = a; else delete st.x[q]; st.sel = null; } draw(); });
      $$('[data-s]', body).forEach(b => b.onclick = () => { const v = st.sel != null ? st.sel : (puestos().find(q => !st.x[q.i]) || {}).i; if (v == null) return UI.toast('Toca primero el puesto que quieres cambiar', 'warn'); st.x[v] = b.dataset.s; st.sel = null; draw(); });
    };
    const guardar = async () => { const ps = puestos(), x = {}; ps.forEach(q => { if (st.x[q.i]) x['p' + q.i] = st.x[q.i]; }); const cap = Object.values(x).includes(st.cap) ? st.cap : null; await C.db.set('partidos/' + p.id + '/alineacion', { modalidad: st.mod, formacion: st.f, puestos: x, capitan: cap, por: S.me.nombre, creado: Date.now() }); };
    /* Se guardan como p0, p1… para que Firebase no los convierta en lista */
    Object.keys(st.x).forEach(k => { if (k[0] === 'p') { st.x[k.slice(1)] = st.x[k]; delete st.x[k]; } });
    draw();
    UI.modal({ title: 'Alineación contra ' + p.rival, size: 'lg', body, actions: [{ label: 'Cancelar' }, { label: 'Enviar por WhatsApp', cls: 'btn-wa', onClick: async () => { await guardar(); const li = s => (s.dorsal ? '#' + s.dorsal + ' ' : '') + corto(s) + (st.cap === s.id ? ' (C)' : ''), ps = puestos(), t = { POR: 'Portero', DEF: 'Defensas', MED: 'Mediocampo', DEL: 'Ataque' }, us = new Set(Object.values(st.x)); U.wa('', '⚽ *ALINEACIÓN ' + CFG.CLUB.nombreCorto.toUpperCase() + '*\n' + App.catName(p.categoria) + ' vs ' + p.rival + '\n' + U.fdate(p.fecha, 'long') + ', ' + p.hora + '\nFormación ' + st.f + '\n' + Object.entries(t).map(([k, n]) => { const l = ps.filter(q => q.li === k).map(q => by(st.x[q.i])).filter(Boolean); return l.length ? '\n*' + n + ':* ' + l.map(li).join(', ') : ''; }).join('') + '\n\n*Suplentes:* ' + (conv.filter(s => !us.has(s.id)).map(li).join(', ') || 'ninguno')); } }, { label: 'Guardar', cls: 'btn-primary', onClick: async () => { await guardar(); UI.toast('Alineación guardada'); } }] });
  };
})();
