/* ==========================================================================
   Descargar la app: queda en el teléfono con el escudo del club.
   Android y computador: aviso del navegador. iPhone: pasos con dibujo,
   porque Apple no permite abrir la instalación desde un botón.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C; if (!C) return;
  const { U, UI, CFG } = C, $ = U.$, K = CFG.ID + '_app_aviso', ag = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ag) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), movil = ios || /android/i.test(ag);
  const dentro = /FBAN|FBAV|Instagram/i.test(ag); // navegador interno de otra app
  const puesta = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let aviso = null;
  const svg = (p, relleno) => '<svg viewBox="0 0 24 24" aria-hidden="true" ' + (relleno ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + '>' + p + '</svg>';
  const COMP = svg('<path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2"/>'), MAS = svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'), PUNTOS = svg('<circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>', true), ESCUDO = '<img src="assets/icon-192.png" alt="">';
  const PASOS = {
    dentro: [[PUNTOS, 'Abre el menú de esta ventana', 'Los puntos de la esquina.'], [COMP, 'Toca “Abrir en el navegador”', 'Safari en iPhone, Chrome en Android.'], [MAS, 'Vuelve a tocar “Descargar la app”', '']],
    ios: [[COMP, 'Toca el botón Compartir', 'Si no lo ves en Safari, toca primero los tres puntos.'], [MAS, 'Elige “Agregar a inicio”', 'Desliza la lista hacia abajo hasta verlo.'], [ESCUDO, 'Toca “Agregar”', 'El escudo queda en tu pantalla de inicio.']],
    android: [[PUNTOS, 'Abre el menú de Chrome', 'Los tres puntos arriba a la derecha.'], [MAS, 'Toca “Agregar a la pantalla principal”', 'En algunos teléfonos dice “Instalar app”.'], [ESCUDO, 'Confirma', 'El escudo queda con tus otras aplicaciones.']],
    otro: [[PUNTOS, 'Abre el menú de Chrome o Edge', ''], [MAS, 'Elige “Instalar”', 'Puede estar dentro de “Transmitir, guardar y compartir”.'], [ESCUDO, 'Confirma', 'El escudo queda con tus programas.']]
  };
  function pasos() {
    const l = PASOS[dentro ? 'dentro' : ios ? 'ios' : movil ? 'android' : 'otro'];
    UI.modal({ title: 'Descargar la app', size: 'sm', body: '<ol class="ins-p">' + l.map(x => '<li><span>' + x[0] + '</span><div><b>' + x[1] + '</b>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</div></li>').join('') + '</ol>', actions: [{ label: 'Entendido', cls: 'btn-primary' }] });
  }
  async function instalar() {
    if (!aviso) return pasos();
    const a = aviso; aviso = null; a.prompt(); const r = await a.userChoice;
    if (r && r.outcome === 'accepted') UI.toast('Listo. Busca el escudo entre tus aplicaciones.');
  }
  function pinta(ya) {
    U.$$('[data-instalar]').forEach(b => { b.classList.toggle('hidden', ya); b.onclick = instalar; });
    const v = $('#instala'), x = $('#instalaNo'); if (!v) return;
    let visto = false; try { visto = !!localStorage.getItem(K); } catch (e) { }
    v.classList.toggle('hidden', ya || !movil || visto);
    x.onclick = () => { try { localStorage.setItem(K, '1'); } catch (e) { } v.classList.add('hidden'); };
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; });
  addEventListener('appinstalled', () => { aviso = null; pinta(true); });
  pinta(puesta());
})();
