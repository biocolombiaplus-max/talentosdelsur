/* ==========================================================================
   Buscador (Ctrl K o la lupa) y hoja “Más” del teléfono: atletas, pantallas
   y acciones en un solo lugar, según lo que cada perfil puede ver.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, App = window.App; const { U, UI } = C; const S = App.S;
  const $ = U.$, $$ = U.$$, esc = U.esc, ico = App.ico;
  const plano = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  App.buscador = () => {
    if (!S.me || $('.modal.busca')) return;
    const pant = App.secciones().flatMap(s => s.l.map(x => ({ icon: x.icon, t: x.label, d: s.g, fn: () => App.go(x.id) }))), acc = App.acciones().map(a => ({ icon: a[1], t: a[2], fn: a[3] }));
    UI.modal({ title: 'Buscar', size: 'busca', body: '<div class="bu-q">' + ico('lupa') + '<input id="buQ" type="search" autocomplete="off" enterkeyhint="go" placeholder="' + (App.can('atletas') ? 'Atleta, pantalla o acción' : 'Pantalla o acción') + '" aria-label="Buscar en la app"></div><div id="buL"></div>', onOpen(ov, close) {
      const q = $('#buQ', ov), L = $('#buL', ov); let l = [], en = 0;
      const draw = () => {
        const v = plano(q.value.trim()), ok = x => v.split(/\s+/).every(p => plano(x.t + ' ' + (x.d || '')).includes(p));
        const at = v && App.can('atletas') ? App.atletas().filter(a => App.buscar(a, q.value)).slice(0, 7).map(a => ({ av: App.avatar(a), t: U.fullName(a), d: App.catName(a.categoria), fn: () => App.go('atleta/' + a.id) })) : [];
        const g = [['Atletas', at], ['Acciones', v ? acc.filter(ok).slice(0, 5) : acc.slice(0, 6)], ['Ir a', v ? pant.filter(ok).slice(0, 7) : []]].filter(x => x[1].length); l = g.flatMap(x => x[1]); en = Math.min(en, Math.max(0, l.length - 1)); let i = 0;
        L.innerHTML = g.map(x => '<h4>' + x[0] + '</h4>' + x[1].map(r => '<button type="button" class="bu-f' + (i === en && v ? ' on' : '') + '" data-i="' + i++ + '">' + (r.av || '<i>' + ico(r.icon) + '</i>') + '<span class="grow"><b>' + esc(r.t) + '</b>' + (r.d ? '<small>' + esc(r.d) + '</small>' : '') + '</span></button>').join('')).join('') || App.empty('No encontramos nada con “' + q.value.trim() + '”.');
        $$('[data-i]', L).forEach(b => b.onclick = () => ir(l[+b.dataset.i]));
      };
      const ir = r => { if (!r) return; close(); setTimeout(r.fn, 260); };
      q.oninput = () => { en = 0; draw(); };
      q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ir(l[en]); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); en = Math.max(0, Math.min(l.length - 1, en + (e.key === 'ArrowDown' ? 1 : -1))); draw(); const o = $('.bu-f.on', L); if (o) o.scrollIntoView({ block: 'nearest' }); } };
      draw(); q.focus();
    } });
  };
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.me) { e.preventDefault(); App.buscador(); } });

  /* Hoja “Más”: todo el menú a la vista, sin desplegar nada */
  App.mapa = () => {
    const sec = App.secciones(), aqui = App.current;
    UI.modal({ title: 'Menú', size: 'mapa', body: '<button type="button" class="ma-q">' + ico('lupa') + '<span>' + (App.can('atletas') ? 'Buscar atleta, pantalla o acción' : 'Buscar pantalla o acción') + '</span></button>' + sec.map(s => (s.g ? '<h4>' + s.g + '</h4>' : '') + '<div class="ma-g">' + s.l.map(x => { const c = x.count ? x.count() : 0; return '<a href="#/' + x.id + '"' + (x.id === aqui ? ' class="on"' : '') + '>' + ico(x.icon) + '<span>' + (x.corto || x.label) + '</span>' + (c ? '<em>' + c + '</em>' : '') + '</a>'; }).join('') + '</div>').join('') + '<div class="ma-p">' + App.avatar({ nombre: S.me.nombre }) + '<span class="grow"><b>' + esc(S.me.nombre) + '</b><small>' + esc(S.me.cargo || C.ROLES[S.me.rol].nombre) + '</small></span><button type="button" class="btn btn-ghost btn-sm" data-sal>Salir</button></div>' + ($('.side-foot [data-instalar]').classList.contains('hidden') ? '' : '<button type="button" class="btn btn-ghost btn-block mt-s" data-ins>Descargar la app</button>'),
      onOpen(ov, close) {
        $('.ma-q', ov).onclick = () => { close(); setTimeout(App.buscador, 260); }; $('[data-sal]', ov).onclick = () => { close(); C.auth.logout(); };
        $$('.ma-g a', ov).forEach(a => a.onclick = () => { if (a.getAttribute('href') === location.hash) close(); }); // las demás cierran al cambiar de pantalla
        if ($('[data-ins]', ov)) $('[data-ins]', ov).onclick = () => { close(); setTimeout(() => $('.side-foot [data-instalar]').click(), 260); };
      } });
  };
})();
